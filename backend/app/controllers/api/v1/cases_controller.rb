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
        save_and_render(case_record, success_status: :created, json_options: { include: :inspections })
      end

      def update
        case_record = Case.find(params[:id])
        case_record.assign_attributes(case_params)
        save_and_render(case_record, json_options: { include: :inspections })
      end

      private

      def case_params
        params.require(:case).permit(:id, :title, :description, :status, :client_name)
      end
    end
  end
end
