package config

import (
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port         string
	DatabaseURL  string
	RedisAddr    string
	Pepper       string
	JWTSecret    string
	S3Endpoint   string
	S3PublicURL  string
	S3User       string
	S3Password   string
	S3Bucket     string
	CookieSecure bool
}

func Load() *Config {
	if err := godotenv.Load(); err != nil {
		println("godotenv:", err.Error())
	}
	return &Config{
		Port:         getEnv("PORT", "8080"),
		DatabaseURL:  getEnv("DATABASE_URL", ""),
		RedisAddr:    getEnv("REDIS_ADDR", "localhost:6379"),
		Pepper:       getEnv("PEPPER", "dev-pepper"),
		JWTSecret:    getEnv("JWT_SECRET", "dev-secret"),
		S3Endpoint:   getEnv("S3_ENDPOINT", "http://s3:9000"),
		S3PublicURL:  getEnv("S3_PUBLIC_URL", "http://localhost:9000"),
		S3User:       getEnv("MINIO_ROOT_USER", "minioadmin"),
		S3Password:   getEnv("MINIO_ROOT_PASSWORD", "change-me-long-password"),
		S3Bucket:     getEnv("S3_BUCKET", "astro-files"),
		CookieSecure: getEnv("COOKIE_SECURE", "false") == "true",
	}
}

func getEnv(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
