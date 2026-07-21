class CreateCasesAndInspections < ActiveRecord::Migration[7.1]
  def change
    enable_extension 'pgcrypto' unless extension_enabled?('pgcrypto')

    create_table :cases, id: :uuid do |t|
      t.string :title, null: false
      t.text :description
      t.string :status, null: false, default: 'open'
      t.string :client_name
      t.datetime :synced_at

      t.timestamps
    end

    create_table :inspections, id: :uuid do |t|
      t.uuid :case_id, null: false
      t.string :inspector_name, null: false
      t.text :notes, null: false
      t.integer :rating, default: 5
      t.datetime :inspection_date

      t.timestamps
    end

    add_foreign_key :inspections, :cases, column: :case_id, on_delete: :cascade
    add_index :cases, :updated_at
    add_index :inspections, :case_id
  end
end
