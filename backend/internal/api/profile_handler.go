package api

import (
	"astro-planner/backend/internal/usecases/profile"
	profileuc "astro-planner/backend/internal/usecases/profile"
	"errors"
	"log"
	"net/http"

	"github.com/go-chi/chi/v5"
)

type ProfileHandler struct {
	ProfileUC *profile.ProfileUseCase
}

// GET /api/profile
func (h *ProfileHandler) Get(w http.ResponseWriter, r *http.Request) {
	userId, _ := r.Context().Value("user_id").(string)
	user, err := h.ProfileUC.GetProfile(r.Context(), userId)
	if err != nil {
		log.Println("ProfileHandler.Get error:", err)
		problem(w, http.StatusInternalServerError, "failed to get profile")
		return
	}
	output := map[string]any{
		"id":        user.ID,
		"email":     user.Email,
		"role":      user.Role,
		"latitude":  user.Latitude,
		"longitude": user.Longitude,
	}
	writeJSON(w, http.StatusOK, output)

}

type UpdateLocationInput struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
}

// put /api/profile

func (h *ProfileHandler) UpdateLocation(w http.ResponseWriter, r *http.Request) {
	userId, _ := r.Context().Value("user_id").(string)
	var input UpdateLocationInput
	if !readJSON(w, r, &input) {
		return
	}
	err := h.ProfileUC.UpdateLocation(r.Context(), userId, input.Latitude, input.Longitude)
	if err != nil {
		if errors.Is(err, profile.ErrInvalidCoordinates) {
			problem(w, http.StatusBadRequest, "coordinates out of range")
			return
		}
		problem(w, http.StatusInternalServerError, "failed to update profile")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "update"})
}

type ChangePasswordInput struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

func (h *ProfileHandler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	userId, ok := r.Context().Value("user_id").(string)
	if !ok || userId == "" {
		problem(w, http.StatusUnauthorized, "no user in context")
		return
	}
	var input ChangePasswordInput
	if !readJSON(w, r, &input) {
		return
	}
	if len(input.NewPassword) < 8 {
		problem(w, http.StatusBadRequest, "new password must be at least 8 characters")
		return
	}
	err := h.ProfileUC.ChangePassword(r.Context(), userId, input.OldPassword, input.NewPassword)
	if err != nil {
		if errors.Is(err, profileuc.ErrWrongOldPassword) {
			problem(w, http.StatusUnauthorized, "incorrect old password")
			return
		}
		if errors.Is(err, profileuc.ErrSamePassword) {
			problem(w, http.StatusBadRequest, "new password must be different")
			return
		}
		problem(w, http.StatusInternalServerError, "failed to change password")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "password changed. please login again"})
}

func (h *ProfileHandler) ListSessions(w http.ResponseWriter, r *http.Request) {
	userId, _ := r.Context().Value("user_id").(string)
	sessions, err := h.ProfileUC.GetSessions(r.Context(), userId)
	if err != nil {
		problem(w, http.StatusInternalServerError, "failed to grt sessions")
		return
	}
	writeJSON(w, http.StatusOK, sessions)
}

func (h *ProfileHandler) RemoveSession(w http.ResponseWriter, r *http.Request) {
	jti := chi.URLParam(r, "jti")
	if jti == "" {
		problem(w, http.StatusBadRequest, "missing jti")
		return
	}
	if err := h.ProfileUC.RemoveSession(r.Context(), jti); err != nil {
		problem(w, http.StatusInternalServerError, "failed to remove session")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *ProfileHandler) ConfirmPasswordChange(w http.ResponseWriter, r *http.Request) {
	token := r.URL.Query().Get("token")
	if token == "" {
		problem(w, http.StatusBadRequest, "missing token")
		return
	}

	if err := h.ProfileUC.ConfirmPasswordChange(r.Context(), token); err != nil {
		problem(w, http.StatusBadRequest, "invalid or expired token")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"status": "password changed. please login again",
	})
}

// POST /api/profile/avatar
func (h *ProfileHandler) UploadAvatar(w http.ResponseWriter, r *http.Request) {
	userID, _ := r.Context().Value("user_id").(string)
	if userID == "" {
		problem(w, http.StatusUnauthorized, "no user")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 5<<20)
	if err := r.ParseMultipartForm(5 << 20); err != nil {
		problem(w, http.StatusBadRequest, "file too large")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		problem(w, http.StatusBadRequest, "missing file")
		return
	}
	defer file.Close()

	url, err := h.ProfileUC.UploadAvatar(r.Context(), userID, file, header)
	if err != nil {
		problem(w, http.StatusInternalServerError, err.Error())
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"avatar_url": url})
}
