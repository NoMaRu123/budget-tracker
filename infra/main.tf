terraform {
  backend "s3" {
    bucket       = "cloud-dev-app-tfstate-089089"
    key          = "budget-tracker/terraform.tfstate"
    region       = "us-east-1"
    use_lockfile = true
  }
  required_providers {
    aws = {
      source = "hashicorp/aws"
    }
  }
}

# Configure the AWS Provider
provider "aws" {
  region = var.aws_region
}

# Fetch the EC2 Instance Connect IP range
data "aws_ip_ranges" "ec2_instance_connect" {
  services = ["EC2_INSTANCE_CONNECT"]
  regions  = [var.aws_region]
}

# Fetch the latest Ubuntu 26.04 LTS AMI from Canonical
data "aws_ssm_parameter" "ubuntu_ami" {
  name = "/aws/service/canonical/ubuntu/server/26.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

# Create a Security Group to allow HTTP (80) and SSH (22) traffic
resource "aws_security_group" "server_sg" {
  name        = "budget-tracker-sg"
  description = "Allow inbound HTTP and SSH traffic"

  ingress {
    description = "HTTP traffic"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH traffic"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = data.aws_ip_ranges.ec2_instance_connect.cidr_blocks
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Provision an EC2 Instance
resource "aws_instance" "server" {
  ami           = data.aws_ssm_parameter.ubuntu_ami.value
  instance_type = var.instance_type

  vpc_security_group_ids = [aws_security_group.server_sg.id]

  # The startup script that installs and starts the app when the server boots.
  # templatefile() fills in ${app_port} before the script is sent to the server.
  user_data = templatefile("${path.module}/user_data.tpl", { app_port = 80 })

  # user_data only runs on first boot, so rebuild the VM whenever the script changes
  user_data_replace_on_change = true

  tags = {
    Name = var.instance_name
  }
}

# Find the Elastic IP made by hand in the console (data = read only, so Destroy never deletes it)
data "aws_eip" "backend" {
  filter {
    name   = "tag:Name"     # search by the Name tag...
    values = [var.eip_name] # ...for "budget-tracker-eip"
  }
}

# Attach it to this deploy's VM (resource = Terraform owns it, so Destroy removes only this link)
resource "aws_eip_association" "backend" {
  instance_id   = aws_instance.server.id  # which VM
  allocation_id = data.aws_eip.backend.id # which Elastic IP
}

# Output the public IP address
output "public_ip" {
  value       = data.aws_eip.backend.public_ip # the fixed Elastic IP (was aws_instance.server.public_ip)
  description = "The fixed public IP of the backend"
}
