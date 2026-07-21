module Api
  module V1
    class InspectionsController < ApplicationController
      def index
        inspections = Inspection.order(created_at: :desc)
        inspections = inspections.where(case_id: params[:case_id]) if params[:case_id].present?
        render json: inspections
      end

      def create
        inspection = Inspection.new(inspection_params)
        if inspection.save
          render json: inspection, status: :created
        else
          render json: { errors: inspection.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def inspection_params
        params.require(:inspection).permit(:id, :case_id, :inspector_name, :notes, :rating, :inspection_date)
      end
    end
  end
end
