require 'rails_helper'

RSpec.describe 'Api::V1::Cases', type: :request do
  describe 'GET /api/v1/cases' do
    it 'returns a list of cases with UUIDv7 primary keys' do
      case_record = Case.create!(title: 'Structural Assessment', status: 'open', client_name: 'Acme Corp')
      
      get '/api/v1/cases'
      expect(response).to have_http_status(:ok)
      
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
      expect(json.first['id']).to eq(case_record.id)
      expect(UUIDv7.valid?(json.first['id'])).to be true
      expect(json.first['title']).to eq('Structural Assessment')
    end
  end

  describe 'POST /api/v1/cases' do
    it 'creates a case with client-provided UUIDv7 or server generated UUIDv7' do
      custom_id = UUIDv7.generate
      post '/api/v1/cases', params: { case: { id: custom_id, title: 'Electrical Inspection', status: 'in_progress', client_name: 'Apex Ltd' } }

      expect(response).to have_http_status(:created)
      json = JSON.parse(response.body)
      expect(json['id']).to eq(custom_id)
      expect(json['title']).to eq('Electrical Inspection')
    end
  end
end
