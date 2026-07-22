require 'rails_helper'

RSpec.describe Case, type: :model do
  describe 'validations' do
    it 'is valid with a title and a permitted status' do
      expect(Case.new(title: 'Roof Survey', status: 'open')).to be_valid
    end

    it 'is invalid without a title' do
      record = Case.new(status: 'open')
      expect(record).not_to be_valid
      expect(record.errors[:title]).to include("can't be blank")
    end

    it 'is invalid with a status outside the permitted set' do
      record = Case.new(title: 'Roof Survey', status: 'cancelled')
      expect(record).not_to be_valid
      expect(record.errors[:status]).to include('is not included in the list')
    end

    it 'accepts every permitted status value' do
      %w[open in_progress completed archived].each do |status|
        expect(Case.new(title: 'T', status: status)).to be_valid
      end
    end
  end

  describe 'UUIDv7 primary key generation' do
    it 'assigns an RFC-compliant UUIDv7 id on create' do
      record = Case.create!(title: 'Bridge Review', status: 'open')
      expect(UUIDv7.valid?(record.id)).to be true
    end

    it 'preserves a client-supplied id instead of overwriting it' do
      client_id = UUIDv7.generate
      record = Case.create!(id: client_id, title: 'Client Case', status: 'open')
      expect(record.id).to eq(client_id)
    end
  end

  describe 'associations' do
    it 'destroys dependent inspections when the case is destroyed' do
      case_record = Case.create!(title: 'Demolition Audit', status: 'open')
      case_record.inspections.create!(inspector_name: 'Ada', notes: 'ok', rating: 3)

      expect { case_record.destroy }.to change(Inspection, :count).by(-1)
    end
  end

  describe '.updated_since scope' do
    it 'returns only cases updated strictly after the given timestamp' do
      old_case = Case.create!(title: 'Old', status: 'open')
      old_case.update_column(:updated_at, 2.days.ago)
      recent_case = Case.create!(title: 'Recent', status: 'open')

      results = Case.updated_since(1.day.ago)

      expect(results).to include(recent_case)
      expect(results).not_to include(old_case)
    end
  end
end
