require 'rails_helper'

RSpec.describe 'Api::V1::Inspections', type: :request do
  let!(:case_record) { Case.create!(title: 'Facade Inspection', status: 'open', client_name: 'Acme') }

  describe 'GET /api/v1/inspections' do
    it 'returns all inspections ordered by newest first' do
      older = case_record.inspections.create!(inspector_name: 'Ada', notes: 'first', rating: 3)
      older.update_column(:created_at, 1.hour.ago)
      newer = case_record.inspections.create!(inspector_name: 'Grace', notes: 'second', rating: 4)

      get '/api/v1/inspections'

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json.map { |i| i['id'] }).to eq([newer.id, older.id])
    end

    it 'filters inspections by case_id when provided' do
      other_case = Case.create!(title: 'Other', status: 'open')
      mine = case_record.inspections.create!(inspector_name: 'Ada', notes: 'mine', rating: 3)
      other_case.inspections.create!(inspector_name: 'Bob', notes: 'theirs', rating: 2)

      get '/api/v1/inspections', params: { case_id: case_record.id }

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
      expect(json.first['id']).to eq(mine.id)
    end
  end

  describe 'POST /api/v1/inspections' do
    it 'creates an inspection with a client-provided UUIDv7' do
      custom_id = UUIDv7.generate

      post '/api/v1/inspections', params: {
        inspection: {
          id: custom_id,
          case_id: case_record.id,
          inspector_name: 'Jane Doe',
          notes: 'Hairline cracks on pillar 3',
          rating: 4
        }
      }

      expect(response).to have_http_status(:created)
      json = JSON.parse(response.body)
      expect(json['id']).to eq(custom_id)
      expect(json['inspector_name']).to eq('Jane Doe')
    end

    it 'returns validation errors for an invalid inspection' do
      post '/api/v1/inspections', params: {
        inspection: { case_id: case_record.id, inspector_name: '', notes: '', rating: 9 }
      }

      expect(response).to have_http_status(:unprocessable_entity)
      json = JSON.parse(response.body)
      expect(json['errors']).to be_present
    end
  end
end
