-- Lugar de cada tramo "juntos" (donde empezó)
ALTER TABLE together_state ADD COLUMN lat REAL;
ALTER TABLE together_state ADD COLUMN lng REAL;
ALTER TABLE together_sessions ADD COLUMN lat REAL;
ALTER TABLE together_sessions ADD COLUMN lng REAL;
