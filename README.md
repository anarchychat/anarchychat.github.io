# Anarchychat
![Image 1](images/game.png)

# Install
```
$ git clone --branch docker https://github.com/anarchychat/anarchychat.github.io
$ cd anarchychat.github.io

# Make these files: 
# - ./docker/db/draw-password.txt
# - ./docker/db/chat-password.txt
# - ./docker/db/root-password.txt

$ docker compose up -d
```

# Update
```
$ docker compose build app --no-cache && docker compose up -d
```

# Architecture
Using PeerJS, TypeScript, NextJS, CSS, MySQL and Socket.IO. No third party services required.

Using Docker with a web app in a Docker from Scratch container, read-only and secrets.
