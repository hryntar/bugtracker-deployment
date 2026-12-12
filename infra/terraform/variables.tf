variable "aws_region" {
  description = "AWS region (Frankfurt is the closest to Lviv)"
  type        = string
  default     = "eu-central-1"
}

variable "instance_type" {
  description = "EC2 instance type; 2 GB RAM fits PostgreSQL, API, NGINX and monitoring"
  type        = string
  default     = "t3.small"
}

variable "ssh_public_key" {
  description = "Public part of the SSH key used by the administrator and by GitHub Actions"
  type        = string
}

variable "ssh_allowed_cidrs" {
  description = "Networks allowed to reach SSH"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}
