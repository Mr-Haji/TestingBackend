#!/bin/bash

start_auth='npm run dev --prefix ./auth_server';
start_effects='npm run dev --prefix ./effects_server';
start_img='npm run dev --prefix ./img_server';
start_api='npm run dev --prefix ./api_server';
start_ws='npm run dev --prefix ./ws_server';
start_jobs='npm run dev --prefix ./jobs_server';
start_stats='npm run dev --prefix ./stats_server';

if docker compose &> /dev/null
then docker compose -f db.yaml up -d
else podman-compose -f db.yaml up -d
fi

npx concurrently --names "AUTH,EFFECTS,IMG,API,WS,JOBS,STATS" -c "white,green,yellow,blue,magenta,cyan,red" "$start_auth" "$start_effects" "$start_img" "$start_api" "$start_ws" "$start_jobs" "$start_stats";