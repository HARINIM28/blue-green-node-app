pipeline {
    agent any

    environment {
        // Define your Docker Hub username
        DOCKERHUB_USER = "harinim2804"
        // Set up "dockerhub-credentials" (Username/Password) in Jenkins Credentials Manager
        DOCKERHUB_CREDS = credentials('dockerhub-credentials')
        // The name of your image
        IMAGE_NAME = "${DOCKERHUB_USER}/node-blue-green"
        // We'll use the Jenkins build number as the image tag
        IMAGE_TAG = "build-${BUILD_NUMBER}"
        // Path on the Jenkins server where the Nginx config is
        NGINX_CONF_PATH = "/path/on/jenkins/server/nginx/current_target.conf"
    }

    stages {
        stage('1. Build & Push Image') {
            steps {
                script {
                    echo "Building and Pushing image: ${IMAGE_NAME}:${IMAGE_TAG}"
                    // Build the new image
                    sh "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} ."
                    
                    // Push to Docker Hub
                    withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', usernameVariable: 'USER', passwordVariable: 'PASS')]) {
                        sh "echo $PASS | docker login -u $USER --password-stdin"
                        sh "docker push ${IMAGE_NAME}:${IMAGE_TAG}"
                        sh "docker logout"
                    }
                }
            }
        }

        stage('2. Determine Target Environment') {
            steps {
                script {
                    // Check which environment is currently live
                    // We'll assume the 'blue-app' container always runs the live code first
                    // A more robust check would read the Nginx config
                    
                    def currentLive = sh(script: "grep -oP 'set \\$target_env \\K[^;]+' ${NGINX_CONF_PATH}", returnStdout: true).trim()

                    if (currentLive == 'blue-app') {
                        env.IDLE_ENV_NAME = "green-app"
                        env.LIVE_ENV_NAME = "blue-app"
                        env.IDLE_VERSION_NAME = "Green"
                    } else {
                        env.IDLE_ENV_NAME = "blue-app"
                        env.LIVE_ENV_NAME = "green-app"
                        env.IDLE_VERSION_NAME = "Blue"
                    }

                    echo "Deploying to IDLE environment: ${env.IDLE_ENV_NAME}"
                }
            }
        }

        stage('3. Deploy to Idle Environment') {
            steps {
                script {
                    echo "Stopping and removing old ${env.IDLE_ENV_NAME} container (if it exists)"
                    sh "docker stop ${env.IDLE_ENV_NAME} || true"
                    sh "docker rm ${env.IDLE_ENV_NAME} || true"
                    
                    echo "Starting new ${env.IDLE_ENV_NAME} container with image ${IMAGE_NAME}:${IMAGE_TAG}"
                    sh """
                        docker run -d \
                            --name ${env.IDLE_ENV_NAME} \
                            --network blue-green-net \
                            -e "APP_VERSION=${env.IDLE_VERSION_NAME}" \
                            ${IMAGE_NAME}:${IMAGE_TAG}
                    """
                    
                    // Simple health check
                    echo "Waiting for ${env.IDLE_ENV_NAME} to be healthy..."
                    sleep 10 // Give it time to start
                    // Add a real health check (e.g., curl) here
                }
            }
        }

        stage('4. Manual Approval for Traffic Switch') {
            steps {
                // At this point, you can test the new deployment internally
                // e.g., by exposing its port: `docker run ... -p 3001:3000`
                // and testing on http://localhost:3001
                
                input "New version deployed to ${env.IDLE_ENV_NAME}. Ready to switch live traffic?"
            }
        }

        stage('5. Switch Live Traffic') {
            steps {
                script {
                    echo "Switching traffic. Pointing Nginx to ${env.IDLE_ENV_NAME}"
                    
                    // Update the Nginx config file
                    sh "echo 'set \$target_env ${env.IDLE_ENV_NAME};' > ${NGINX_CONF_PATH}"
                    
                    // Tell Nginx to reload its configuration
                    sh "docker exec nginx-proxy nginx -s reload"
                    
                    echo "Deployment complete! ${env.IDLE_ENV_NAME} is now LIVE."
                }
            }
        }

        stage('6. Post-Deployment (Cleanup)') {
            steps {
                script {
                    echo "Old environment ${env.LIVE_ENV_NAME} is still running for quick rollback."
                    echo "It will be replaced on the next deployment."
                }
            }
        }
    }
}