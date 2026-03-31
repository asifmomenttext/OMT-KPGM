# # pull official base image
# FROM node:14.0.0

# # set working directory
# WORKDIR /app

# # add `/app/node_modules/.bin` to $PATH
# ENV PATH /app/node_modules/.bin:$PATH

# # install app dependencies
# COPY package.json ./
# COPY package-lock.json ./
# RUN npm cache clean --force
# RUN npm cache verify
# # RUN npm install --silent
# RUN npm install react-scripts@3.4.1 -g --silent
# RUN npm update --silent
# RUN npm audit fix
# RUN npm run build

# # add app
# COPY . ./
# COPY ./000-default.conf /etc/apache2/sites-available/000-default.conf
# COPY ./apache2.conf /etc/apache2/apache2.conf
# COPY ./.htaccess /var/www/html/

# RUN ls /app
# COPY ./app/build/* /var/www/html/

# production environment
# start app
# CMD ["npm", "start"]

# COPY --from=build-step ./build /var/www/html/
# FROM node:14.0.0 AS build
# FROM httpd:latest
FROM ubuntu:22.04
RUN apt-get -y update
RUN apt-get -y upgrade
RUN apt-get update

RUN DEBIAN_FRONTEND=noninteractive TZ=IST/UTC+5:30 apt-get -y install tzdata
RUN apt-get update && apt-get install -y apache2 apache2-utils
# WORKDIR /build

# COPY package-lock.json package-lock.json
# COPY public/ public
# COPY src/ src
# COPY package.json package.json
# RUN npm install --silent
# RUN npm run build

# FROM httpd:alpine
WORKDIR /var/www/html
COPY ./000-default.conf /etc/apache2/sites-available/000-default.conf
COPY ./apache2.conf /etc/apache2/apache2.conf
# COPY ./.htaccess /var/www/html/
# COPY ./docker-entrypoint.sh /build/
# COPY --from=build /build/build/ .
RUN a2enmod rewrite
COPY ./build/ /var/www/html/

EXPOSE 80
CMD ["apache2ctl", "-D" ,"FOREGROUND"]
