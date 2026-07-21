require_relative 'boot'

require 'rails'
require 'active_model/railtie'
require 'active_record/railtie'
require 'action_controller/railtie'
require 'action_view/railtie'

Bundler.require(*Rails.groups)

module CaseTechBackend
  class Application < Rails::Application
    config.load_defaults 7.1
    config.api_only = true
    config.autoload_paths += %W[#{config.root}/app/lib]
  end
end
