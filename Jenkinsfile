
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
                 echo 'Scanning backend dependencies for vulnerabilities'

                 dir('backend') {
                    bat '"C:\\Tools\\Trivy\\trivy.exe" fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .'
                 }
             }
        }


        stage('Docker Build') {
            steps {
                echo 'Building ThreatWatch Docker image'
                bat 'docker build -t preksha2006/threatwatch-backend:v1 ./backend'
            }
        }

stage('Docker Hub Push') {
    steps {
        withCredentials([usernamePassword(
            credentialsId: 'dockerhub-credentials',
            usernameVariable: 'DOCKER_USER',
            passwordVariable: 'DOCKER_TOKEN'
        )]) {
            bat 'echo %DOCKER_TOKEN%| docker login -u %DOCKER_USER% --password-stdin'
            bat 'docker push preksha2006/threatwatch-backend:v1'
            bat 'docker logout'
        }
    }
}

    }
}
