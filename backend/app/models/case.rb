class Case < ApplicationRecord
  has_many :inspections, dependent: :destroy

  validates :title, presence: true
  validates :status, inclusion: { in: %w[open in_progress completed archived] }

  scope :updated_since, ->(timestamp) { where('updated_at > ?', timestamp) if timestamp.present? }
end
