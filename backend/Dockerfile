FROM alpine:3.20

ARG PB_VERSION=0.25.9
WORKDIR /pb

RUN apk add --no-cache ca-certificates unzip wget \
 && wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" -O /tmp/pocketbase.zip \
 && unzip /tmp/pocketbase.zip -d /pb \
 && rm /tmp/pocketbase.zip

COPY pb_migrations ./pb_migrations
RUN mkdir -p /pb/pb_data

ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-c", "./pocketbase serve --http=0.0.0.0:${PORT} --dir=/pb/pb_data"]
