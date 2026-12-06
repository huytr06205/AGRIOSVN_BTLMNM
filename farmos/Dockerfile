FROM farmos/farmos:3.x-dev

RUN apt-get -o Acquire::Check-Valid-Until=false -o Acquire::Check-Date=false update \
    && apt-get install -y --no-install-recommends postgresql-client curl \
    && rm -rf /var/lib/apt/lists/*

COPY config/services.cors.yml /usr/local/share/farmos/services.cors.yml
COPY entrypoint-init.sh /usr/local/bin/entrypoint-init.sh

RUN sed -i 's/\r$//' /usr/local/bin/entrypoint-init.sh \
    && chmod +x /usr/local/bin/entrypoint-init.sh

ENTRYPOINT ["/usr/local/bin/entrypoint-init.sh"]
