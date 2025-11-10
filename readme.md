# back
# SOURCE CODE REPO

## docker-compose port maps:

- Redis => 6379
- MongoDB => 27017
- MainAPI => 4000
- Websockets => 2000
- ImageService => 8080
- JobsServer => 5000
- EffectsServer => 6000

## sample .env file (\* = optional)

```
AES_SECRET=x
TOKEN_SECRET=x
TWILIO_ACCOUNT_SID=x
TWILIO_AUTH_TOKEN=x
TWILIO_SERVICE_SID=x
ONESIGNAL_APP_ID=x
ONESIGNAL_API_KEY=x
APP_ENV=x
CLUSTER_SECRET=x
CLOUD_NAME=x
CLOUD_KEY=x
CLOUD_SECRET=x
NODE_ENV*=x
COUNTRY_CODE*=x
```

## Volume mounts

../livo-database (for mongodb)
../livo-cache (for redis)

#
