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

  describe 'GET /api/v1/cases with updated_since' do
    it 'returns only cases updated after the supplied timestamp' do
      old_case = Case.create!(title: 'Old Case', status: 'open')
      old_case.update_column(:updated_at, 2.days.ago)
      recent_case = Case.create!(title: 'Recent Case', status: 'open')

      get '/api/v1/cases', params: { updated_since: 1.day.ago.iso8601 }

      expect(response).to have_http_status(:ok)
      ids = JSON.parse(response.body).map { |c| c['id'] }
      expect(ids).to include(recent_case.id)
      expect(ids).not_to include(old_case.id)
    end
  end

  describe 'GET /api/v1/cases/:id' do
    it 'returns a single case with nested inspections' do
      case_record = Case.create!(title: 'Detailed Case', status: 'open')
      case_record.inspections.create!(inspector_name: 'Ada', notes: 'ok', rating: 3)

      get "/api/v1/cases/#{case_record.id}"

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json['id']).to eq(case_record.id)
      expect(json['inspections'].length).to eq(1)
    end

    it 'returns 404 when the case does not exist' do
      get "/api/v1/cases/#{UUIDv7.generate}"

      expect(response).to have_http_status(:not_found)
      expect(JSON.parse(response.body)['error']).to be_present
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

    it 'returns validation errors when the title is missing' do
      post '/api/v1/cases', params: { case: { status: 'open', client_name: 'Apex Ltd' } }

      expect(response).to have_http_status(:unprocessable_entity)
      expect(JSON.parse(response.body)['errors']).to include("Title can't be blank")
    end
  end

  describe 'PATCH /api/v1/cases/:id' do
    it 'updates an existing case' do
      case_record = Case.create!(title: 'Original', status: 'open')

      patch "/api/v1/cases/#{case_record.id}", params: { case: { title: 'Updated', status: 'completed' } }

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json['title']).to eq('Updated')
      expect(json['status']).to eq('completed')
    end

    it 'returns validation errors for an invalid update' do
      case_record = Case.create!(title: 'Original', status: 'open')

      patch "/api/v1/cases/#{case_record.id}", params: { case: { status: 'bogus' } }

      expect(response).to have_http_status(:unprocessable_entity)
      expect(JSON.parse(response.body)['errors']).to be_present
    end
  end
end
