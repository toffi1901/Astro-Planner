package repository

import (
	"astro-planner/backend/internal/entities"
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type SatelliteRepository struct {
	db *pgxpool.Pool
}

type IsatelliteRepository interface {
	Save(ctx context.Context, sat *entities.Satellite) error
	List(ctx context.Context) ([]*entities.Satellite, error)
	GetByNoradID(ctx context.Context, noradID int64) (*entities.Satellite, error)
}

func NewSatelliteRepository(db *pgxpool.Pool) *SatelliteRepository {
	return &SatelliteRepository{db: db}
}

func (r *SatelliteRepository) Save(ctx context.Context, sat *entities.Satellite) error {
	_, err := r.db.Exec(ctx, `
	INSERT INTO satellites (norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (norad_id) DO UPDATE SET 
			satellite_name = EXCLUDED.satellite_name,
			tle_line1 = EXCLUDED.tle_line1,
			tle_line2 = EXCLUDED.tle_line2,
			last_updated_tle = EXCLUDED.last_updated_tle
	`, sat.NoradID, sat.Name, sat.Type, sat.TLELine1, sat.TLELine2, sat.LastUpdatedTLE, sat.IsActive)
	return err
}

func (r *SatelliteRepository) List(ctx context.Context) ([]*entities.Satellite, error) {
	rows, err := r.db.Query(ctx, `
	SELECT norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active
		FROM satellites
		ORDER BY norad_id `)
	if err != nil {
		return nil, err
	}

	defer rows.Close()
	var sats []*entities.Satellite
	for rows.Next() {
		sat := &entities.Satellite{}
		err := rows.Scan(&sat.NoradID, &sat.Name, &sat.Type, &sat.TLELine1, &sat.TLELine2, &sat.LastUpdatedTLE, &sat.IsActive)
		if err != nil {
			return nil, err
		}
		sats = append(sats, sat)
	}
	return sats, err
}

var ErrSatelliteNotFound = errors.New("satellite not found")

func (r *SatelliteRepository) GetByNoradID(ctx context.Context, noradID int64) (*entities.Satellite, error) {
	sat := &entities.Satellite{}
	err := r.db.QueryRow(ctx, `
		SELECT norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active
		FROM satellites
		WHERE norad_id = $1
	`, noradID).Scan(
		&sat.NoradID, &sat.Name, &sat.Type,
		&sat.TLELine1, &sat.TLELine2,
		&sat.LastUpdatedTLE, &sat.IsActive,
	)
	if err == pgx.ErrNoRows {
		return nil, ErrSatelliteNotFound
	}
	if err != nil {
		return nil, err
	}
	return sat, nil
}

func (r *SatelliteRepository) GetFaveSatellites(ctx context.Context, filter string, value string) ([]entities.Satellite, error) {
	var rows pgx.Rows
	var err error
	var result []entities.Satellite
	switch filter {
	case "":
		rows, err = r.db.Query(ctx, `SELECT norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active
			FROM satellites
			WHERE is_active=true
			LIMIT 50`)
	case "type":
		rows, err = r.db.Query(ctx, `SELECT norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active
			FROM satellites
			WHERE satellite_type=$1`, value)
	case "name":
		rows, err = r.db.Query(ctx, `SELECT norad_id, satellite_name, satellite_type, tle_line1, tle_line2, last_updated_tle, is_active
			FROM satellites
			WHERE satellite_name=$1`, value)
	case "favorites":
		rows, err = r.db.Query(ctx, `SELECT s.norad_id, s.satellite_name, s.satellite_type, s.tle_line1, s.tle_line2, s.last_updated_tle, s.is_active
			FROM satellites s
			JOIN favorites f ON s.norad_id = f.norad_id
			WHERE f.user_id = $1`, value)
	default:
		return result, nil
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var sat entities.Satellite
		err := rows.Scan(&sat.NoradID, &sat.Name, &sat.Type,
			&sat.TLELine1, &sat.TLELine2,
			&sat.LastUpdatedTLE, &sat.IsActive)
		if err != nil {
		}
		result = append(result, sat)

	}
	if len(result) == 0 {
		return nil, ErrSatelliteNotFound
	}
	return result, nil
}
