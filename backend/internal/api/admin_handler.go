package api

import (
	adminuc "astro-planner/backend/internal/usecases/admin"
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

type AdminHandler struct {
	AdminUC *adminuc.AdminUseCase
}

type ChangeRoleInput struct {
	Role string `json:"role"`
}

func (h *AdminHandler) ChangeRole(w http.ResponseWriter, r *http.Request) {
	userId := chi.URLParam(r, "id")
	var input ChangeRoleInput
	if !readJSON(w, r, &input) {
		return
	}
	err := h.AdminUC.ChangeUserRole(r.Context(), userId, input.Role)
	if err != nil {
		log.Println(" ОШИБКА СМЕНЫ РОЛИ:", err)
		if errors.Is(err, adminuc.ErrInvalidRole) {
			problem(w, http.StatusBadRequest, "invalid role")
			return
		}
		problem(w, http.StatusInternalServerError, "failed to change role")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "role updated"})
}

type BlockInput struct {
	IsBlocked bool `json:"is_blocked"`
}

func (h *AdminHandler) BlockUser(w http.ResponseWriter, r *http.Request) {
	userId := chi.URLParam(r, "id")
	var input BlockInput
	if !readJSON(w, r, &input) {
		return
	}
	if err := h.AdminUC.SetBlockStatus(r.Context(), userId, input.IsBlocked); err != nil {
		problem(w, http.StatusInternalServerError, "failed to change block status")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "block status updated"})
}

func (h *AdminHandler) RemoveAllSessions(w http.ResponseWriter, r *http.Request) {
	userId := chi.URLParam(r, "id")
	if err := h.AdminUC.Sessions.DeleteAllUserSessions(r.Context(), userId); err != nil {
		problem(w, http.StatusInternalServerError, "failed to remove sessions")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) RevokeAllSessions(w http.ResponseWriter, r *http.Request) {
	targetUserID := chi.URLParam(r, "id")
	if targetUserID == "" {
		problem(w, http.StatusBadRequest, "missing user id")
		return
	}

	if err := h.AdminUC.RemoveAllUserSessions(r.Context(), targetUserID); err != nil {
		problem(w, http.StatusInternalServerError, "failed to revoke sessions")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) ListUsers(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("search")
	limit := 50

	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if v, err := strconv.Atoi(limitStr); err == nil {
			limit = v
		}
	}

	users, err := h.AdminUC.ListUsers(r.Context(), search, limit)
	if err != nil {
		problem(w, http.StatusInternalServerError, "failed to list users")
		return
	}

	writeJSON(w, http.StatusOK, users)
}
