#!/bin/bash
service httpd restart
apachectl configtest
httpd -D FOREGROUND
