terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "us-east-1"
}

variable "environment" {
  default = "production"
}

variable "db_username" {
  type    = string
  default = "casetech_admin"
}

# Sensitive: supply via TF_VAR_db_password, a .tfvars file excluded from VCS,
# or a secrets manager. Never hardcode credentials in source.
variable "db_password" {
  type      = string
  sensitive = true
}

# AWS ECS Cluster
resource "aws_ecs_cluster" "casetech_cluster" {
  name = "casetech-cluster-${var.environment}"
}

# AWS ECS Fargate Task Definition for Rails API
resource "aws_ecs_task_definition" "casetech_api" {
  family                   = "casetech-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "512"
  memory                   = "1024"

  container_definitions = jsonencode([
    {
      name      = "rails-api"
      image     = "123456789012.dkr.ecr.us-east-1.amazonaws.com/casetech-api:latest"
      essential = true
      portMappings = [
        {
          containerPort = 3000
          hostPort      = 3000
        }
      ]
      environment = [
        { name = "RAILS_ENV", value = "production" }
      ]
    }
  ])
}

# AWS RDS PostgreSQL Instance (Encrypted at rest)
resource "aws_db_instance" "casetech_rds" {
  allocated_storage     = 20
  max_allocated_storage = 100
  engine                = "postgres"
  engine_version        = "15.4"
  instance_class        = "db.t4g.micro"
  db_name               = "casetech_production"
  username              = var.db_username
  password              = var.db_password
  storage_encrypted     = true
  skip_final_snapshot   = true
}

# AWS S3 Bucket for Presigned Document & Media Storage
resource "aws_s3_bucket" "casetech_documents" {
  bucket = "casetech-field-documents-${var.environment}"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "s3_encryption" {
  bucket = aws_s3_bucket.casetech_documents.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}
