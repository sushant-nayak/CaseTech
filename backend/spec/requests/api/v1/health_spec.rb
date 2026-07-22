require 'rails_helper'

RSpec.describe 'Api::V1::Health', type: :request do
  describe 'GET /api/v1/health' do
    it 'reports the service status, environment and database connectivity' do
      get '/api/v1/health'

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)

      expect(json['status']).to eq('ok')
      expect(json['environment']).to eq('test')
      expect(json['database']).to eq('connected')
      expect { Time.iso8601(json['timestamp']) }.not_to raise_error
    end
  end
end
