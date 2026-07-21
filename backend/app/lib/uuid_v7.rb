# Frozen_string_literal: true
require 'securerandom'

module UUIDv7
  # Generates a standard RFC-compliant UUIDv7
  # 48 bits timestamp (ms) + 12 bits version (0111) + 62 bits random/sequence
  def self.generate(time: Time.now)
    ms = (time.to_f * 1000).to_i
    
    high = (ms & 0xFFFFFFFFFFFF) << 16
    high |= 0x7000 # Version 7
    high |= (SecureRandom.random_number(0x1000) & 0x0FFF)

    low = 0x8000000000000000 # Variant 1 (10xx)
    low |= (SecureRandom.random_number(0x3FFFFFFFFFFFFFFF) & 0x3FFFFFFFFFFFFFFF)

    format('%08x-%04x-%04x-%04x-%012x',
           (high >> 32) & 0xFFFFFFFF,
           (high >> 16) & 0xFFFF,
           high & 0xFFFF,
           (low >> 48) & 0xFFFF,
           low & 0xFFFFFFFFFFFF)
  end

  def self.valid?(uuid)
    return false unless uuid.is_a?(String)
    regex = /\A[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i
    !regex.match(uuid).nil?
  end
end
