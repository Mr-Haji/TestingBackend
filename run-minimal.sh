#!/bin/bash

start_auth='npm run dev --prefix ./auth_server';
start_effects='npm run dev --prefix ./effects_server';
start_api='npm run dev --prefix ./api_server';
start_ws='npm run dev --prefix ./ws_server';
start_img='npm run dev --prefix ./img_server';



npx concurrently --names "AUTH,EFFECTS,API,WS,IMG" -c "white,green,yellow,blue,orange" "$start_auth" "$start_effects" "$start_api" "$start_ws" "$start_img";