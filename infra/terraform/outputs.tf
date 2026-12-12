output "public_ip" {
  description = "Static public IP of the application server"
  value       = aws_eip.app.public_ip
}

output "app_url" {
  value = "http://${aws_eip.app.public_ip}"
}

output "ssh_command" {
  value = "ssh -i ~/.ssh/bugtracker_deploy ubuntu@${aws_eip.app.public_ip}"
}
