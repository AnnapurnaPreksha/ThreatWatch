
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'ThreatWatch source code checkout'
                checkout scm
            }
        }

        stage('Build') {
            steps {
                echo 'Installing backend dependencies'
                dir('backend') {
                    bat 'npm install'
                }
            }
        }

        stage('Test') {
            steps {
                echo 'Running ThreatWatch tests'
                dir('backend') {
                    bat 'npm test --if-present'
                }
            }
        }

        stage('Trivy Dependency Scan') {
            steps {
                echo 'Scanning backend dependencies for vulnerabilities'
                dir('backend') {
                    bat '"C:\\Tools\\Trivy\\trivy.exe" fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .'
                }
            }
        }

        stage('Docker Build') {
            steps {
                echo 'Building ThreatWatch Docker image locally'
                bat 'docker build -t threatwatch-backend:v1 ./backend'
            }
        }
    }

    post {
        success {
            echo 'ThreatWatch CI/CD pipeline completed successfully!'
        }
        failure {
            echo 'ThreatWatch pipeline failed. Check the stage logs.'
        }
    }
}
