package main

import (
	"context"
	"log"
	"net/http"

	"github.com/go-chi/chi/v5"

	"astro-planner/backend/internal/api"
	"astro-planner/backend/internal/auth"
	"astro-planner/backend/internal/config"
	"astro-planner/backend/internal/entities"
	"astro-planner/backend/internal/repository"
	"astro-planner/backend/internal/storage"
	adminuc "astro-planner/backend/internal/usecases/admin"
	authuc "astro-planner/backend/internal/usecases/auth"
	fileuc "astro-planner/backend/internal/usecases/file"
	profileuc "astro-planner/backend/internal/usecases/profile"
	satuc "astro-planner/backend/internal/usecases/satellite"

	authcrypto "astro-planner/backend/internal/auth"

	"github.com/go-chi/cors"
)

func main() {
	cfg := config.Load()
	ctx := context.Background()

	pool, err := storage.NewPostgres(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal("postgres: ", err)
	}
	defer pool.Close()

	rdb, err := storage.NewRedis(ctx, cfg.RedisAddr)
	if err != nil {
		log.Fatal("redis: ", err)
	}
	defer rdb.Close()
	mailer := auth.NewMailer("mailpit", 1025, "noreply@astro-planner.local")

	userRepo := repository.NewPostgresUserRepository(pool)
	sessionRepo := repository.NewSessionRepository(rdb)
	limiterRepo := repository.NewLimiterRepository(rdb)
	satRepo := repository.NewSatelliteRepository(pool)
	s3Client, err := storage.NewS3(
		ctx,
		"http://s3:9000",
		"http://localhost:9000", // публичный URL для фронтенда (из браузера)
		"minioadmin",
		"change-me-long-password",
		"astro-files",
	)
	if err != nil {
		log.Fatal("s3: ", err)
	}
	fileRepo := repository.NewFileRepo(pool)
	fileUC := fileuc.NewFileUseCase(fileRepo, s3Client)

	registerUC := authuc.NewRegisterUseCase(userRepo, cfg.Pepper)
	if _, err := userRepo.GetByEmail(ctx, "admin@psp.ru"); err != nil {
		hash, err := authcrypto.HashPassword("admin", cfg.Pepper)
		if err != nil {
			log.Println("seed admin hash error:", err)
		} else {
			admin := &entities.User{
				Email:        "admin@psp.ru",
				Name:         "Администратор",
				PasswordHash: hash,
				Role:         "admin",
				IsBlocked:    false,
			}
			if err := userRepo.Create(ctx, admin); err != nil {
				log.Println("seed admin create error:", err)
			} else {
				log.Println("Администратор по умолчанию создан: admin@psp.ru / admin")
			}
		}
	}
	loginUC := authuc.NewLoginUseCase(userRepo, sessionRepo, limiterRepo, cfg.Pepper, cfg.JWTSecret)
	logoutUC := authuc.NewLogoutUseCase(sessionRepo)
	refreshUC := authuc.NewRefreshUseCase(sessionRepo, cfg.JWTSecret)

	profileUC := profileuc.NewProfileUseCase(userRepo, sessionRepo, cfg.Pepper, mailer, fileUC)
	predictUC := satuc.NewPredictUseCase(satRepo, userRepo)
	getUC := satuc.NewGetterUseCase(satRepo, userRepo)
	adminUC := adminuc.NewAdminUseCase(userRepo, sessionRepo)
	adminHandler := &api.AdminHandler{AdminUC: adminUC}

	authHandler := &api.AuthHandler{
		RegisterUC: registerUC,
		LoginUC:    loginUC,
		LogoutUC:   logoutUC,
		RefreshUC:  refreshUC,
	}
	profileHandler := &api.ProfileHandler{
		ProfileUC: profileUC,
	}
	satHandler := &api.SatelliteHandler{
		Repo:      satRepo,
		PredictUC: predictUC,
		GetUC:     getUC,
	}

	celestialRepo := repository.NewCelestialRepo(pool)

	fileHandler := &api.FileHandler{FileUC: fileUC}
	celestialHandler := &api.CelestialHandler{Repo: celestialRepo,
		S3: s3Client}

	r := chi.NewRouter()
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: []string{"http://localhost:5500",
			"http://127.0.0.1:5500",
			"http://localhost:5173",
			"http://127.0.0.1:5173",
			"http://localhost:3000",
			"http://127.0.0.1:3000"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		AllowCredentials: true, // для рефреш токен
		MaxAge:           300,
	}))
	r.Use(api.Logging)
	fetchTLEUC := satuc.NewFetchTLEUseCase(satRepo)
	go func() {
		log.Println("Начинаю загрузку TLE данных...")
		if err := fetchTLEUC.Execute(ctx); err != nil {
			log.Println("Ошибка загрузки TLE:", err)
		} else {
			log.Println("TLE успешно загружены!")
		}
	}()

	r.Post("/api/auth/register", authHandler.Register)
	r.Post("/api/auth/login", authHandler.Login)
	r.Post("/api/auth/refresh", authHandler.Refresh)
	r.Get("/api/satellites", satHandler.List)

	r.Post("/api/auth/register", authHandler.Register)
	r.Post("/api/auth/login", authHandler.Login)
	r.Post("/api/auth/refresh", authHandler.Refresh)
	r.Get("/api/profile/password/confirm", profileHandler.ConfirmPasswordChange) // <-- Добавить сюда
	r.Get("/api/satellites", satHandler.List)

	r.Group(func(r chi.Router) {
		r.Use(api.AuthMiddleware(sessionRepo, cfg.JWTSecret))
		r.Post("/api/profile/avatar", profileHandler.UploadAvatar)
		r.Post("/api/auth/logout", authHandler.Logout)
		r.Get("/api/profile", profileHandler.Get)
		r.Put("/api/profile", profileHandler.UpdateLocation)
		r.Put("/api/profile/password", profileHandler.ChangePassword)
		r.Get("/api/satellites/filter", satHandler.GetSatellites)
		r.Post("/api/satellites/{norad_id}/predict", satHandler.Predict)
		r.Post("/api/files/upload", fileHandler.Upload)
		r.Group(func(r chi.Router) {
			r.Use(api.RequireRole("admin"))
			r.Get("/api/admin/users", adminHandler.ListUsers)
			r.Patch("/api/admin/users/{id}/role", adminHandler.ChangeRole)
			r.Patch("/api/admin/users/{id}/block", adminHandler.BlockUser)
			r.Delete("/api/admin/users/{id}/sessions", adminHandler.RemoveAllSessions)
			r.Delete("/api/admin/users/{id}/sessions", adminHandler.RevokeAllSessions)
		})
		r.Get("/api/celestial-objects", celestialHandler.List)
		r.Get("/api/profile/sessions", profileHandler.ListSessions)
		r.Delete("/api/profile/sessions/{jti}", profileHandler.RemoveSession)

	})

	log.Println("Server on :" + cfg.Port)
	log.Fatal(http.ListenAndServe(":"+cfg.Port, r))
}
