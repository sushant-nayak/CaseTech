require 'rails_helper'

RSpec.describe UUIDv7 do
  describe '.generate' do
    it 'produces a self-validating RFC-compliant UUIDv7 string' do
      uuid = described_class.generate

      expect(uuid).to be_a(String)
      expect(uuid.length).to eq(36)
      expect(described_class.valid?(uuid)).to be true
    end

    it 'sets the version nibble to 7' do
      uuid = described_class.generate
      # 15th hex character (3rd group, 1st char) encodes the version
      expect(uuid[14]).to eq('7')
    end

    it 'sets the variant nibble to one of 8, 9, a or b' do
      uuid = described_class.generate
      # 20th hex character (4th group, 1st char) encodes the variant
      expect(%w[8 9 a b]).to include(uuid[19].downcase)
    end

    it 'encodes the millisecond timestamp so ids are time-sortable' do
      earlier = described_class.generate(time: Time.at(1_700_000_000))
      later   = described_class.generate(time: Time.at(1_700_000_001))

      expect(earlier).to be < later
    end

    it 'generates unique values on successive calls' do
      uuids = Array.new(1000) { described_class.generate }
      expect(uuids.uniq.length).to eq(1000)
    end
  end

  describe '.valid?' do
    it 'returns true for a freshly generated UUIDv7' do
      expect(described_class.valid?(described_class.generate)).to be true
    end

    it 'accepts uppercase hex characters' do
      expect(described_class.valid?(described_class.generate.upcase)).to be true
    end

    it 'returns false for a UUIDv4 (wrong version nibble)' do
      expect(described_class.valid?('550e8400-e29b-41d4-a716-446655440000')).to be false
    end

    it 'returns false for a malformed string' do
      expect(described_class.valid?('not-a-uuid')).to be false
    end

    it 'returns false for non-string input' do
      expect(described_class.valid?(nil)).to be false
      expect(described_class.valid?(12345)).to be false
      expect(described_class.valid?(:symbol)).to be false
    end
  end
end
