ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-alpine AS build

USER root
RUN apk add --no-cache \
    build-base \
    pkgconf \
    python3 \
    ca-certificates \
#    nano \
    git

WORKDIR /app
ENV NODE_ENV=production

#RUN ls

#COPY ./ /app/

#RUN ls /app

RUN git clone -b staging --single-branch https://github.com/anarchychat/anarchychat.github.io .

RUN npm ci
RUN npm run build
RUN npm prune --omit=dev

RUN set -eu; \
    mkdir -p /rootfs/usr/local/bin /rootfs/lib /rootfs/usr/lib; \
    cp -L /usr/local/bin/node /rootfs/usr/local/bin/node; \
    cp -a /lib/. /rootfs/lib/; \
    cp -a /usr/lib/. /rootfs/usr/lib/; \
    mkdir -p /rootfs/etc/ssl/certs; \
    cp -a /etc/ssl/certs/. /rootfs/etc/ssl/certs/; \
    mkdir -p /rootfs/tmp; \
    chmod 1777 /rootfs/tmp; \
    cp -a /etc/ssl/cert.pem /rootfs/etc/ssl/cert.pem

# Setting environment variables through docker
# work, even without any shells available

# If you need busybox shell
#RUN mkdir -p /rootfs/bin; \
#    cp -a /bin/busybox /rootfs/bin/busybox; \
#    cp -L /bin/sh /rootfs/bin/sh

# If you need ALL busybox applets
#RUN cp -L /bin/* /rootfs/bin/

# If you need all of usr
#RUN mkdir -p /rootfs/usr/bin; \
#    cp -a /usr/bin /rootfs/usr/

# If you need all of etc
#RUN mkdir -p /rootfs/etc; \
#    cp -a /etc /rootfs/

# If you need all of sbin
#RUN mkdir -p /rootfs/usr/sbin; \
#    cp -a /usr/sbin /rootfs/usr

FROM scratch AS app

COPY --from=build /rootfs/ /
WORKDIR /app
COPY --from=build --chown=10001:10001 /app /app

ENV NODE_ENV=production \
    DOCKER_ENV=true \
    HOSTNAME=db \
    DRAW_DATABASE_DB=drawing \
    DRAW_DATABASE_USER=drawing \
    CHAT_DATABASE_DB=chatting \
    CHAT_DATABASE_USER=chatting \
    PORT=3000

USER 10001:10001

ENV DOCKER_ENV="true"
ENTRYPOINT ["/usr/local/bin/node", "/app/node_modules/tsx/dist/cli.mjs", "/app/backend/server.ts"]
