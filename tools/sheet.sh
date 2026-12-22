#!/bin/bash
dir=$1; cols=$2; shift 2
cd "$dir" && montage "$@" -tile "${cols}x" -geometry 853x480+4+4 sheet.jpg
