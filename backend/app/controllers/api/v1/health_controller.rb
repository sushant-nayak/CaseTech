module Api
  module V1
    class HealthController < ApplicationController
      def show
        render json: {
          status: 'ok',
          timestamp: Time.current.iso8601,
          environment: Rails.env,
          database: ActiveRecord::Base.connection.active? ? 'connected' : 'disconnected'
        }
      end
    end
  end
end
