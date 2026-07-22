# Allowed origins are read from the CASETECH_ALLOWED_ORIGINS environment
# variable (comma-separated). Falls back to local development origins.
allowed_origins = ENV.fetch(
  'CASETECH_ALLOWED_ORIGINS',
  'http://localhost:5173,http://127.0.0.1:5173'
).split(',').map(&:strip).reject(&:empty?)

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*allowed_origins)

    resource '/api/*',
      headers: :any,
      methods: [:get, :post, :put, :patch, :delete, :options, :head]
  end
end
