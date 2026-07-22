module Api
  module V1
    class SyncController < ApplicationController
      def create
        sync_time = Time.current
        applied_cases_count = 0
        applied_inspections_count = 0

        last_synced_at = parse_time(params[:last_synced_at], 'last_synced_at')

        ActiveRecord::Base.transaction do
          # 1. Process client cases
          (params[:cases] || []).each do |c_params|
            applied = upsert_from_client(Case, c_params, sync_time) do |cp|
              {
                title: cp[:title],
                description: cp[:description],
                status: cp[:status] || 'open',
                client_name: cp[:client_name],
            case_record = Case.find_or_initialize_by(id: c_params[:id])
            
            # Upsert if new or if client timestamp is newer
            client_updated_at = parse_time(c_params[:updated_at], 'case updated_at') || sync_time
            if case_record.new_record? || case_record.updated_at.nil? || client_updated_at >= case_record.updated_at
              case_record.assign_attributes(
                title: c_params[:title],
                description: c_params[:description],
                status: c_params[:status] || 'open',
                client_name: c_params[:client_name],
                synced_at: sync_time
              }
            end
            applied_cases_count += 1 if applied
          end

          # 2. Process client inspections
          (params[:inspections] || []).each do |i_params|
            applied = upsert_from_client(Inspection, i_params, sync_time) do |ip|
              {
                case_id: ip[:case_id],
                inspector_name: ip[:inspector_name],
                notes: ip[:notes],
                rating: ip[:rating] || 5,
                inspection_date: ip[:inspection_date] || sync_time
              }
            inspection_record = Inspection.find_or_initialize_by(id: i_params[:id])
            
            client_updated_at = parse_time(i_params[:updated_at], 'inspection updated_at') || sync_time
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
            applied_inspections_count += 1 if applied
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
      rescue InvalidTimestampError => e
        render json: { error: e.message }, status: :bad_request
      end

      private

      class InvalidTimestampError < StandardError; end

      # Parses an ISO8601 timestamp, returning nil when blank and raising a
      # handled InvalidTimestampError (rendered as 400) for malformed input,
      # instead of letting Time.zone.parse bubble up as an opaque 500.
      def parse_time(value, field)
        return nil if value.blank?

        Time.zone.parse(value.to_s) ||
          raise(InvalidTimestampError, "Invalid timestamp for #{field}: #{value.inspect}")
      rescue ArgumentError
        raise InvalidTimestampError, "Invalid timestamp for #{field}: #{value.inspect}"
      end

      private

      # Upserts a record from a client payload using last-write-wins conflict
      # resolution: the record is only written when it is new or the client's
      # `updated_at` is at least as recent as the server's. The block maps the
      # client params to the attributes to assign. Returns true when applied.
      def upsert_from_client(model, client_params, sync_time)
        record = model.find_or_initialize_by(id: client_params[:id])

        client_updated_at =
          client_params[:updated_at].present? ? Time.zone.parse(client_params[:updated_at]) : sync_time

        return false unless record.new_record? || record.updated_at.nil? || client_updated_at >= record.updated_at

        record.assign_attributes(yield(client_params))
        record.save!
        true
      end
    end
  end
end
