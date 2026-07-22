class ApplicationController < ActionController::API
  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActiveRecord::RecordInvalid, with: :render_unprocessable_entity

  private

  def render_not_found(exception)
    render json: { error: exception.message }, status: :not_found
  end

  def render_unprocessable_entity(exception)
    render json: { errors: exception.record.errors.full_messages }, status: :unprocessable_entity
  end

  # Persists a record and renders it as JSON, or renders its validation
  # errors with a 422 status. `success_status` and `json_options` (e.g.
  # `include: :inspections`) let callers customise the successful response.
  def save_and_render(record, success_status: :ok, json_options: {})
    if record.save
      render json: record.as_json(json_options), status: success_status
    else
      render json: { errors: record.errors.full_messages }, status: :unprocessable_entity
    end
  end
end
