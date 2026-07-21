Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      get 'health', to: 'health#show'
      post 'sync', to: 'sync#create'

      resources :cases, only: [:index, :show, :create, :update] do
        resources :inspections, only: [:index, :create]
      end

      resources :inspections, only: [:index, :create]
    end
  end
end
