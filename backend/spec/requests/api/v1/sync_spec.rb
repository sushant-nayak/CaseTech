require 'rails_helper'

RSpec.describe 'Api::V1::Sync', type: :request do
  describe 'POST /api/v1/sync' do
    it 'batch processes offline created cases and inspections with UUIDv7 keys' do
      case_id = UUIDv7.generate
      inspection_id = UUIDv7.generate

      sync_payload = {
        last_synced_at: nil,
        cases: [
          {
            id: case_id,
            title: 'Bridge Structural Review',
            description: 'Inspect support pillars',
            status: 'open',
            client_name: 'Dept of Transport',
            updated_at: Time.current.iso8601
          }
        ],
        inspections: [
          {
            id: inspection_id,
            case_id: case_id,
            inspector_name: 'Jane Doe',
            notes: 'Minor surface hairline cracks detected on Pillar 3',
            rating: 4,
            inspection_date: Time.current.iso8601,
            updated_at: Time.current.iso8601
          }
        ]
      }

      post '/api/v1/sync', params: sync_payload, as: :json

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)

      expect(json['applied_count']['cases']).to eq(1)
      expect(json['applied_count']['inspections']).to eq(1)
      expect(Case.exists?(id: case_id)).to be true
      expect(Inspection.exists?(id: inspection_id)).to be true

      saved_inspection = Inspection.find(inspection_id)
      expect(saved_inspection.inspector_name).to eq('Jane Doe')
      expect(saved_inspection.case_id).to eq(case_id)
    end

    it 'returns a 400 with a clear error for a malformed last_synced_at timestamp' do
      post '/api/v1/sync', params: { last_synced_at: 'not-a-timestamp', cases: [], inspections: [] }, as: :json

      expect(response).to have_http_status(:bad_request)
      json = JSON.parse(response.body)
      expect(json['error']).to include('Invalid timestamp for last_synced_at')
    end

    it 'returns a 400 with a clear error for a malformed case updated_at timestamp' do
      sync_payload = {
        last_synced_at: nil,
        cases: [
          {
            id: UUIDv7.generate,
            title: 'Bridge Structural Review',
            status: 'open',
            client_name: 'Dept of Transport',
            updated_at: 'garbage-date'
          }
        ],
        inspections: []
      }

      post '/api/v1/sync', params: sync_payload, as: :json

      expect(response).to have_http_status(:bad_request)
      json = JSON.parse(response.body)
      expect(json['error']).to include('Invalid timestamp for case updated_at')
    end
  end
end
