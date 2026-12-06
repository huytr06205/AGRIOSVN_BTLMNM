FROM farmos/farmos:3.x-dev

RUN apt-get -o Acquire::Check-Valid-Until=false -o Acquire::Check-Date=false update \
    && apt-get install -y --no-install-recommends postgresql-client curl \
    && rm -rf /var/lib/apt/lists/* \
    && rm -f /usr/local/etc/php/conf.d/*xdebug* \
    && printf "memory_limit=192M\nopcache.memory_consumption=64\nopcache.interned_strings_buffer=8\nopcache.max_accelerated_files=10000\nopcache.validate_timestamps=0\n" > /usr/local/etc/php/conf.d/99-low-spec.ini \
    && printf "<IfModule mpm_prefork_module>\n\tStartServers 2\n\tMinSpareServers 1\n\tMaxSpareServers 3\n\tMaxRequestWorkers 12\n\tMaxConnectionsPerChild 500\n</IfModule>\n" > /etc/apache2/mods-available/mpm_prefork.conf

COPY config/services.cors.yml /usr/local/share/farmos/services.cors.yml
COPY entrypoint-init.sh /usr/local/bin/entrypoint-init.sh

RUN sed -i 's/\r$//' /usr/local/bin/entrypoint-init.sh \
    && chmod +x /usr/local/bin/entrypoint-init.sh

ENTRYPOINT ["/usr/local/bin/entrypoint-init.sh"]
