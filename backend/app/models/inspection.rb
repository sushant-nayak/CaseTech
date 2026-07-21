class Inspection < ApplicationRecord
  belongs_to :case, foreign_key: :case_id

  validates :inspector_name, presence: true
  validates :notes, presence: true
  validates :rating, numericality: { greater_than_or_equal_to: 1, less_than_or_equal_to: 5 }
end
