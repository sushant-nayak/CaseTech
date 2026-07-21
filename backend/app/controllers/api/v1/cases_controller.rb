module Api
  module V1
    class CasesController < ApplicationController
      def index
        cases = Case.includes(:inspections).order(updated_at: :desc)
        cases = cases.updated_since(params[:updated_since]) if params[:updated_since].present?
        
        render json: cases.as_json(include: :inspections)
      end

      def show
        case_record = Case.includes(:inspections).find(params[:id])
        render json: case_record.as_json(include: :inspections)
      end

      def create
        case_record = Case.new(case_params)
        if case_record.save
          render json: case_record.as_json(include: :inspections), status: :created
        else
          render json: { errors: case_record.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def update
        case_record = Case.find(params[:id])
        if case_record.update(case_params)
          render json: case_record.as_json(include: :inspections)
        else
          render json: { errors: case_record.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def case_params
        params.require(:case).permit(:id, :title, :description, :status, :client_name)
      end
    end
  end
end
