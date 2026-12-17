-- Development-only seed data for Hospital Management System (HMS)
-- IMPORTANT: Never run this automatically in production.
-- Note: Replace placeholder password_hash values in Phase 2 when bcryptjs is installed,
-- or use the Phase 2 seed helper.

BEGIN;

INSERT INTO departments (name, description)
VALUES
  ('General Medicine', 'Primary care, general consultations, and internal medicine'),
  ('Cardiology', 'Heart and cardiovascular care'),
  ('Pediatrics', 'Medical care for infants, children, and adolescents'),
  ('Orthopedics', 'Musculoskeletal system, bones, and joints')
ON CONFLICT (name) DO NOTHING;l

COMMIT;
