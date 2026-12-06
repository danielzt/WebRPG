FROM debian:trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends apache2 libapache2-mod-php php-sqlite3 php-mbstring ca-certificates \
 && a2dismod -q mpm_event && a2enmod -q mpm_prefork php8.4 headers \
 && mkdir -p /var/lib/webrpg && chown www-data:www-data /var/lib/webrpg \
 && rm -rf /var/lib/apt/lists/*

COPY docker/apache.conf /etc/apache2/conf-available/webrpg.conf
RUN a2enconf -q webrpg

WORKDIR /app
COPY src/ src/
COPY public/ public/
COPY tests/ tests/
COPY tools/ tools/

ENV DB_PATH=/var/lib/webrpg/jogo.sqlite
EXPOSE 80
CMD ["apache2ctl", "-D", "FOREGROUND"]
