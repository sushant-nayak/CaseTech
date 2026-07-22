require 'rails_helper'

RSpec.describe Inspection, type: :model do
  let(:parent_case) { Case.create!(title: 'Parent Case', status: 'open') }

  def build_inspection(attrs = {})
    Inspection.new({ case: parent_case, inspector_name: 'Ada', notes: 'All good', rating: 4 }.merge(attrs))
  end

  describe 'validations' do
    it 'is valid with all required attributes' do
      expect(build_inspection).to be_valid
    end

    it 'is invalid without an inspector name' do
      record = build_inspection(inspector_name: nil)
      expect(record).not_to be_valid
      expect(record.errors[:inspector_name]).to include("can't be blank")
    end

    it 'is invalid without notes' do
      record = build_inspection(notes: nil)
      expect(record).not_to be_valid
      expect(record.errors[:notes]).to include("can't be blank")
    end

    it 'requires a case association' do
      record = build_inspection(case: nil)
      expect(record).not_to be_valid
      expect(record.errors[:case]).to include('must exist')
    end

    describe 'rating numericality' do
      it 'accepts ratings within the 1..5 range' do
        (1..5).each { |r| expect(build_inspection(rating: r)).to be_valid }
      end

      it 'rejects a rating below 1' do
        expect(build_inspection(rating: 0)).not_to be_valid
      end

      it 'rejects a rating above 5' do
        expect(build_inspection(rating: 6)).not_to be_valid
      end
    end
  end

  describe 'UUIDv7 primary key generation' do
    it 'assigns an RFC-compliant UUIDv7 id on create' do
      record = build_inspection
      record.save!
      expect(UUIDv7.valid?(record.id)).to be true
    end
  end

  describe 'associations' do
    it 'belongs to a case' do
      record = build_inspection
      record.save!
      expect(record.case).to eq(parent_case)
    end
  end
end
