module Api
  module V1
    class SyncController < ApplicationController
      def create
        sync_time = Time.current
        applied_cases_count = 0
        applied_inspections_count = 0

        last_synced_at = params[:last_synced_at].present? ? Time.zone.parse(params[:last_synced_at]) : nil

        ActiveRecord::Base.transaction do
          # 1. Process client cases
          (params[:cases] || []).each do |c_params|
            case_record = Case.find_or_initialize_by(id: c_params[:id])
            
            # Upsert if new or if client timestamp is newer
            client_updated_at = c_params[:updated_at].present? ? Time.zone.parse(c_params[:updated_at]) : sync_time
            if case_record.new_record? || case_record.updated_at.nil? || client_updated_at >= case_record.updated_at
              case_record.assign_attributes(
                title: c_params[:title],
                description: c_params[:description],
                status: c_params[:status] || 'open',
                client_name: c_params[:client_name],
                synced_at: sync_time
              )
              case_record.save!
              applied_cases_count += 1
            end
          end

          # 2. Process client inspections
          (params[:inspections] || []).each do |i_params|
            inspection_record = Inspection.find_or_initialize_by(id: i_params[:id])
            
            client_updated_at = i_params[:updated_at].present? ? Time.zone.parse(i_params[:updated_at]) : sync_time
            if inspection_record.new_record? || inspection_record.updated_at.nil? || client_updated_at >= inspection_record.updated_at
              inspection_record.assign_attributes(
                case_id: i_params[:case_id],
                inspector_name: i_params[:inspector_name],
                notes: i_params[:notes],
                rating: i_params[:rating] || 5,
                inspection_date: i_params[:inspection_date] || sync_time
              )
              inspection_record.save!
              applied_inspections_count += 1
            end
          end
        end

        # 3. Gather server delta updates since last_synced_at
        server_cases = last_synced_at ? Case.where('updated_at > ?', last_synced_at) : Case.all
        server_inspections = last_synced_at ? Inspection.where('updated_at > ?', last_synced_at) : Inspection.all

        render json: {
          synced_at: sync_time.iso8601,
          applied_count: {
            cases: applied_cases_count,
            inspections: applied_inspections_count
          },
          server_cases: server_cases.as_json(include: :inspections),
          server_inspections: server_inspections.as_json
        }
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: "Sync failed: #{e.message}" }, status: :unprocessable_entity
      end
    end
  end
end
