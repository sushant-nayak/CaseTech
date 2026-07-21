class ApplicationRecord < ActiveRecord::Base
  primary_abstract_class

  before_validation :generate_uuidv7_id, on: :create

  private

  def generate_uuidv7_id
    self.id ||= UUIDv7.generate if respond_to?(:id=)
  end
end
