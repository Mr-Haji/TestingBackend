#!/bin/bash

for FOLDER in 'img_server' 'jobs_server' 'ws_server' 'effects_server' 'auth_server' 'stats_server'; do
    rm -rf ./${FOLDER}/src/config/linked;
    cp -R -v ./api_server/src/config/linked ./${FOLDER}/src/config;
done;