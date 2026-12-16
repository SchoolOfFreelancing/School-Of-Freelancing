<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

[Home](/) / [Resource Center](/resource-center) / Docker Containerize Guide

# Containerize a Legacy Web Application with Docker

Transform any web application into a containerized, production-ready deployment.

## Overview

This guide teaches containerizing existing web applications with Docker. You'll create a Dockerfile, build optimized images, and deploy with Docker Compose — enabling reliable, scalable deployments.

## Prerequisites

- Docker installed on your development machine
- Your web application source code (Node.js, Python, PHP, etc.)
- Basic familiarity with your application's dependencies

## Step 1: Create a Dockerfile

Create a `Dockerfile` in your application's root directory:

```
# Use official base image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --only=production

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s CMD curl -f http://localhost:3000/health || exit 1

# Start application
CMD ["npm", "start"]
```

## Step 2: Build the Docker Image

```
docker build -t myapp:1.0 .
```

Test locally:

```
docker run -p 3000:3000 myapp:1.0
```

## Step 3: Create Docker Compose

Create `docker-compose.yml` for multi-container orchestration:

```
version: '3.8'
services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:password@db:5432/app
    depends_on:
      - db
    restart: always
    volumes:
      - ./logs:/app/logs

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=app
    volumes:
      - db_data:/var/lib/postgresql/data
    restart: always

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - /etc/letsencrypt:/etc/letsencrypt
    depends_on:
      - web
    restart: always

volumes:
  db_data:
```

## Step 4: Deploy to Production

```
docker-compose up -d
```

Verify all services running:

```
docker-compose ps
```

## Step 5: SSL/HTTPS Configuration

Install Certbot on the host and mount certificates into the nginx container:

```
sudo certbot certonly --standalone -d yourdomain.com
```

## Next Steps

- Implement health checks and monitoring
- Set up automated backups for database containers
- Deploy to production servers with Compose
- Implement container logging and monitoring

Learn more in our [Docker Training](/freelancing-training/docker-training) program.

## Production Architecture Checklist & Official References

Every step in this production implementation guide follows upstream vendor standards, zero-trust firewall isolation, and automated verification practiced across 20+ countries by Principal Mentor Karim (Masum) ([Government-Verified Freelancer Credential](https://schooloffreelancing.com/legal/credential-verification)). Before promoting any configuration to live client traffic, verify rollback snapshots, TLS certificate chains, systemd service recovery, and structured audit logs.

### Authoritative Standards & Primary Documentation

- [Docker Official Multi-Stage Build Docs](https://docker.com)
- [Docker Compose Production Specification](https://docker.com)
- [OCI Container Runtime Standard](https://opencontainers.org)

## Frequently Asked Questions

### What resources and services are available in How to Containerize a Legacy Web Application?

How to Containerize a Legacy Web Application provides structured access to School Of Freelancing's 21 live 1-on-1 technical courses, 24 fixed-price engineering services, and verified global compliance policies.

### Are School Of Freelancing services available worldwide?

Yes, School Of Freelancing serves students and enterprise clients worldwide across 20 primary countries including the United States, United Kingdom, Canada, Germany, Australia, Singapore, and Bangladesh.

### How are School Of Freelancing courses and support services rated?

School Of Freelancing maintains a verified 5.0 out of 5.0 average rating across 36 student and client reviews.
