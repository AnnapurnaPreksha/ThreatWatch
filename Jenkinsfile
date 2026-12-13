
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

        stage('Pipeline Complete') {
            steps {
                echo 'ThreatWatch basic CI pipeline completed!'
            }
        }

        stage('Trivy Dependency Scan') {
            steps {
                 bat '"C:\\Tools\\Trivy\\trivy.exe" --version'
             }
        }
    }
}
