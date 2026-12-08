#!/system/bin/sh

# ================================================================
# 和平精英 (com.tencent.tmgp.pubgmhd) 超级清理脚本 v2.7
# 按三角洲行动 v2.7 方式改造 | 支持用户 0 / 10 / 999
# 清理方式与三角洲版完全一致（区块顺序不变）：
#   停进程 → 清用户数据/下发缓存 → 随机重置全局设备标识 →
#   随机重置全局 DRMID → 系统参数优化 → 重装游戏 → 重启
# ----------------------------------------------------------------
# 与三角洲版差异：
#   1. 包名/日志/横幅切换为和平精英
#   2. UE4 工程目录自动识别（探测 files/UE4Game/ 下真实目录，
#      探测不到才用备用名 ShadowTrackerExtra——绝不写死错误路径）
#   3. 移除三角洲专属文件条目（godcmd_history / nbavmc_*.dat 等），
#      其余腾讯 SDK / ACE / turing / Puffer 清理逻辑原样保留
#   4. 补上 log_fail 定义（三角洲版调用过但漏定义）
#   5. 冷号计时由 App 按 1/3/7/30 天接管，脚本本身不重启（App 端
#      完成对话框会提示重启使 SSAID/DRMID 生效）
#  v2.5 高风险/隔离/三方封禁专项（对齐三角洲 v2.7）：
#   6. UE4 Saved 整目录重置 + app_* 全扫，覆盖未来新增标记目录
#   7. ACE/Turing/QIMEI/frida 残留与封号日志（ANR/tombstone/dropbox）
#   8. 身份固化到 /data/adb/qson_dfm，重启后序列号/Build/指纹/OAID/MAC 不还原
#   9. 清理后审计 pubgm_residual.log（ban/risk/isolate/freeze/network）
# ================================================================

PKG="com.tencent.tmgp.pubgmhd"
UE4_PROJ="ShadowTrackerExtra"
LOGFILE="/data/local/tmp/pubgm_clean.log"
AUTO_REBOOT=1        # 1=跑完自动重启（SSAID 修改必须重启后才生效）；0=不重启
PERSIST_IDENTITY=1   # 1=把本次身份固化到开机脚本（重启后保持同一台"新设备"）
PERSIST_MAC=1        # 1=开机重新套用本次生成的 MAC
IDENT_DIR="/data/adb/qson_dfm"
IDENT_CONF="$IDENT_DIR/identity.conf"
LOG_PREFIX="\033[36m[INFO]\033[0m"
OK_PREFIX="\033[32m[OK]\033[0m"
WARN_PREFIX="\033[33m[WARN]\033[0m"
ERR_PREFIX="\033[31m[ERR]\033[0m"

log_info() { printf '\r\033[K%b %s\n' "$LOG_PREFIX" "$*"; }
log_ok() { printf '\r\033[K%b %s\n' "$OK_PREFIX" "$*"; }
log_warn() { printf '\r\033[K%b %s\n' "$WARN_PREFIX" "$*"; }
log_err() { printf '\r\033[K%b %s\n' "$ERR_PREFIX" "$*"; }

# --------------------------------------------------
# v3.0 游戏运行保护：检测到目标游戏仍在运行（含后台进程）时
# 直接退出，不执行任何清理、不 force-stop、不改任何数据。
# --------------------------------------------------
game_running_pid() {
    local pkg="$1" p cmd
    if command -v pidof >/dev/null 2>&1; then
        p=$(pidof "$pkg" 2>/dev/null | awk '{print $1}')
        [ -n "$p" ] && { echo "$p"; return 0; }
    fi
    for p in /proc/[0-9]*; do
        [ -r "$p/cmdline" ] || continue
        cmd=$(tr '\0' ' ' < "$p/cmdline" 2>/dev/null)
        case "$cmd" in
            *"$pkg"*) echo "${p##*/}"; return 0 ;;
        esac
    done
    return 1
}

game_running_guard() {
    local p gname="${GAME_NAME:-$PKG}"
    p=$(game_running_pid "$PKG")
    if [ -n "$p" ]; then
        log_err "检测到 $gname 仍在运行（PID $p），已中止：本次不执行任何清理"
        log_warn "请先从最近任务里完全退出游戏，再重新执行清理"
        echo "GAME_RUNNING_ABORT pkg=$PKG pid=$p"
        exit 3
    fi
    log_ok "游戏未运行，允许清理"
}

log_fail() { printf '\r\033[K%b %s\n' "$ERR_PREFIX" "$*"; }

# --------------------------------------------------
# 0.1 终端 UI 层：进度条 / 实时清理计数 / 统计卡
#     只是"让清理看得见"，不改变任何清理行为
# --------------------------------------------------
C_RST='\033[0m'; C_B='\033[1m'; C_DIM='\033[2m'
C_CYAN='\033[36m'; C_GREEN='\033[32m'; C_YEL='\033[33m'
C_MAG='\033[35m'; C_BLUE='\033[34m'
TTY=0; [ -t 1 ] && TTY=1
CLEAN_CNT=0        # 已清理残留项计数
FREED_KB=0         # 释放存储（KB，du 前后差值累计）
STEP_NO=0
STEP_ALL=6
START_TS=$(date +%s)

say() { printf '\r\033[K%b\n' "$*"; }
nl()  { printf '\n'; }

# 进度条：bar <百分比> <说明>
bar() {
    local pct="$1" msg="$2" w=26 fill=0 i=0 B=""
    case "$pct" in ''|*[!0-9]*) pct=0;; esac
    [ "$pct" -gt 100 ] && pct=100
    fill=$((pct * w / 100))
    while [ $i -lt $fill ]; do B="${B}█"; i=$((i+1)); done
    while [ $i -lt $w ]; do B="${B}░"; i=$((i+1)); done
    printf '%b  %s %3d%%  %b%b\n' "${C_CYAN}${C_B}" "$B" "$pct" "$msg" "$C_RST"
}

# 分步标题：step <标题>
step() {
    STEP_NO=$((STEP_NO + 1))
    local pct=$((STEP_NO * 100 / STEP_ALL))
    nl
    say "${C_B}${C_BLUE}▌${C_RST} ${C_B}[${STEP_NO}/${STEP_ALL}] $1${C_RST}"
    bar "$pct" ""
}

# du 安全取值（KB），失败返回 0
du_kb() {
    local v
    v=$(du -sk "$1" 2>/dev/null | awk '{print $1}')
    case "$v" in ''|*[!0-9]*) echo 0;; *) echo "$v";; esac
}

file_contains() {
    local f="$1" pat="$2"
    case "$f" in
        *.gz) gzip -dc "$f" 2>/dev/null | grep -qiE "$pat" ;;
        *) grep -aqiE "$pat" "$f" 2>/dev/null ;;
    esac
}

# 清理包装：统计项数 + 终端实时显示正在清理的文件名
wipe() {
    local a
    for a in "$@"; do
        [ -e "$a" ] || [ -L "$a" ] || continue
        CLEAN_CNT=$((CLEAN_CNT + 1))
        if [ "$TTY" = 1 ]; then
            printf '\r%b  ├ 正在清理 %-24s 累计 %d 项%b' "${C_DIM}" "${a##*/}" "$CLEAN_CNT" "$C_RST"
        fi
    done
    command rm -rf "$@"
}

# 倒计时：countdown <秒> <说明>
countdown() {
    local n="$1" msg="$2"
    if [ "$TTY" != 1 ]; then sleep "$n"; return; fi
    while [ "$n" -gt 0 ]; do
        printf '\r%b  %s %d... %b' "${C_YEL}${C_B}" "$msg" "$n" "$C_RST"
        sleep 1
        n=$((n - 1))
    done
    printf '\r\033[K%b  %s ✓%b\n' "${C_GREEN}${C_B}" "$msg" "$C_RST"
}

# 启动横幅
banner() {
    nl
    say "${C_B}${C_MAG}╔════════════════════════════════════════════════╗${C_RST}"
    say "${C_B}${C_MAG}║${C_RST}  ${C_B}和平精英 · 超级清理${C_RST}  ${C_DIM}v2.6${C_RST}"
    say "${C_B}${C_MAG}║${C_RST}  ${C_DIM}com.tencent.tmgp.pubgmhd · root · 高风险/隔离/三方日志清理${C_RST}"
    say "${C_B}${C_MAG}╚════════════════════════════════════════════════╝${C_RST}"
}

# 完成统计卡
print_summary() {
    local dur=$(( $(date +%s) - START_TS ))
    local mb=$((FREED_KB / 1024))
    nl
    say "${C_B}┌───────────────────────────────────────${C_RST}"
    say "${C_B}│ ▌ 清理完成 · 执行统计${C_RST}"
    say "${C_B}├───────────────────────────────────────${C_RST}"
    say "${C_B}│${C_RST}   残留项清理   ${C_GREEN}${C_B}${CLEAN_CNT} 项${C_RST}"
    say "${C_B}│${C_RST}   释放存储     ${C_GREEN}${C_B}${mb} MB${C_RST}"
    say "${C_B}│${C_RST}   标识重置     序列号 / IMEI / MEID / MAC /"
    say "${C_B}│${C_RST}                android_id / SSAID / 指纹 / DRMID"
    say "${C_B}│${C_RST}   本次用时     ${C_B}${dur} 秒${C_RST}"
    say "${C_B}└───────────────────────────────────────${C_RST}"
    bar 100 "全部完成"
}

# --------------------------------------------------
# 0. 随机与解析工具
# --------------------------------------------------

# 随机 hex 串，$1=长度
rnd_hex() {
    tr -dc 'a-f0-9' < /dev/urandom | head -c "$1"; echo
}

# 随机数字串，$1=长度
rnd_num() {
    tr -dc '0-9' < /dev/urandom | head -c "$1"; echo
}

# 生成 15 位带 Luhn 校验位的合法 IMEI
gen_imei() {
    # 随机 14 位来自 /dev/urandom（内核 CSPRNG），awk 仅算 Luhn 校验位
    local s=$(rnd_num 14)
    local cd=$(awk -v raw="x$s" 'BEGIN{
      s=substr(raw,2); sum=0;
      for(i=14;i>=1;i--){
        d=substr(s,i,1)+0;
        if((15-i)%2==1){ d*=2; if(d>9) d-=9 }
        sum+=d
      }
      print (10-(sum%10))%10
    }')
    echo "$s$cd"
}

# 把字符串里的每一位数字各自随机替换
rand_digits_in() {
    # 数字池来自 /dev/urandom；awk 只做替换不做随机，杜绝 srand 弱种子跨机撞序列
    local s="$1"
    local pool=$(rnd_num ${#s})
    echo "$s" | awk -v raw="x$pool" 'BEGIN{p=substr(raw,2);k=1}
    {
      s=$0; r="";
      for(i=1;i<=length(s);i++){
        c=substr(s,i,1);
        if(c>="0" && c<="9"){ c=substr(p,k,1); k++ }
        r=r c
      }
      print r
    }'
}

# 从 XML 行里取 value="..."，取不到再退化取标签内容
xml_get() {
    local f="$1" key="$2" v
    v=$(grep "$key" "$f" | sed -n 's/.*value="\([^"]*\)".*/\1/p' | head -n 1)
    [ -z "$v" ] && v=$(grep "$key" "$f" | sed -n 's/.*>\([^<][^<]*\)<.*/\1/p' | head -n 1)
    echo "$v"
}

# 清空目录内容，$1=目录 $2=要保留的文件名（可为空）
clear_dir_contents() {
    local d="$1" keep="$2" f bn
    for f in "$d"/* "$d"/.[!.]* "$d"/..?*; do
        [ -e "$f" ] || continue
        bn="${f##*/}"
        if [ -n "$keep" ] && [ "$bn" = "$keep" ]; then
            continue
        fi
        wipe "$f"
    done
}

# --------------------------------------------------
# 1. 清理单个用户的数据（包含 /data/user/<uid> 和 /storage/emulated/<uid>）
# --------------------------------------------------
# 清掉该用户所有游戏资源落点（OBB / 数据 / 媒体）
wipe_game_resources() {
    local uid="$1"
    wipe "/storage/emulated/$uid/Android/data/$PKG" \
         "/storage/emulated/$uid/Android/obb/$PKG" \
         "/storage/emulated/$uid/Android/media/$PKG" \
         "/data/media/$uid/Android/data/$PKG" \
         "/data/media/$uid/Android/obb/$PKG" \
         "/data/media/$uid/Android/media/$PKG"
}

clean_user() {
    local uid="$1"
    local user_data="/data/user/$uid/$PKG"
    local user_storage="/storage/emulated/$uid/Android/data/$PKG"

    if [ ! -d "$user_data" ]; then
        log_warn "用户 $uid 未安装 $PKG，清理外部资源残留"
        wipe_game_resources "$uid"
        wipe "/data/user_de/$uid/$PKG"
        return
    fi

    log_info "清理用户 $uid ..."
    local kb_before=$(du_kb "$user_data")
    [ -d "$user_storage" ] && kb_before=$(( kb_before + $(du_kb "$user_storage") ))


    # 通用 app_* 目录先扫一遍，覆盖未来新增的 SDK/缓存目录
    local f
    for f in "$user_data"/app_*; do
        [ -e "$f" ] || [ -L "$f" ] || continue
        wipe "$f"
    done
    wipe "$user_data/no_backup"

    # UE4 工程目录自动识别（探测 files/UE4Game/ 下真实目录；
    # 探测不到才用备用名 ShadowTrackerExtra）
    local proj=""
    local p
    for p in "$user_data/files/UE4Game"/*; do
        [ -d "$p" ] || continue
        proj="${p##*/}"
        break
    done
    [ -z "$proj" ] && proj="$UE4_PROJ"
    log_info "UE4 工程目录: $proj"

    # ---- /data/user/<uid>/com.tencent.tmgp.pubgmhd ----
    wipe "$user_data/app_appcache"
    wipe "$user_data/app_crashrecord"
    wipe "$user_data/app_crashSight"
    wipe "$user_data/app_databases"
    wipe "$user_data/app_geolocation"
    wipe "$user_data/app_midaslib_0"
    wipe "$user_data/app_midaslib_1"
    wipe "$user_data/app_midasodex"
    wipe "$user_data/app_midasplugins"
    wipe "$user_data/app_tbs"
    wipe "$user_data/app_tbs_64"
    wipe "$user_data/app_textures"
    wipe "$user_data/app_texturespp_tbs_64"
    wipe "$user_data/app_tbs_common_share"
    wipe "$user_data/app_webview_msdk_inner_webview"
    wipe "$user_data/app_webview"
    wipe "$user_data/app_turingdfp"
    wipe "$user_data/app_turingfd"
    wipe "$user_data/app_turingsmi"
    wipe "$user_data/cache"
    wipe "$user_data/code_cache"
    wipe "$user_data/databases"
    wipe "$user_data/shared_prefs"
    wipe "$user_data/files/ano_tmp"
    wipe "$user_data/files/app"
    wipe "$user_data/files/beacon"
    wipe "$user_data/files/com.gcloudsdk.gcloud.gvoice"
    wipe "$user_data/files/data"
    wipe "$user_data/files/live_log"
    wipe "$user_data/files/popup"
    wipe "$user_data/files/qm"
    wipe "$user_data/files/tdm_tmp"
    wipe "$user_data/files/wupSCache"
    wipe "$user_data/files/perfsight"
    wipe "$user_data/files/shell_cache"
    wipe "$user_data/files/apm_qcc_finally"
    wipe "$user_data/files/apm_qcc"
    wipe "$user_data/files/apm_qcc_preonce"
    wipe "$user_data/files/apm_qcc_preonce_cache"
    wipe "$user_data/files/hawk_data"
    wipe "$user_data/files/itop_login.txt"
    wipe "$user_data/files/jwt_token.txt"
    wipe "$user_data/files/MSDK.mmap3"
    wipe "$user_data/files/com.tencent.tdm.qimei.sdk.QimeiSDK"
    wipe "$user_data/files/com.tencent.tbs.qimei.sdk.QimeiSDK"
    wipe "$user_data/files/com.tencent.qimei.sdk.QimeiSDK"
    wipe "$user_data/files/com.tencent.open.config.json.1110543085"
    wipe "$user_data/files/.iii"
    wipe "$user_data/files/.system_android_l2"
    wipe "$user_data/files/ace_shell_di.dat"
    wipe "$user_data/files/libwbsafeedit_64.so"
    wipe "$user_data/files/login-identifier.txt"
    wipe "$user_data/files/tdm_counter"
    wipe "$user_data/files/tdm_track.dat"
    wipe "$user_data/files/TRI_CM_AUDIT"
    wipe "$user_data/files/tri_init"
    wipe "$user_data/app_cn.wsds.sdk.game.data"

    # v2.5 观察期/高风险/隔离专项：ACE/Turing/QIMEI/frida 残留 + 封号日志
    wipe "$user_data/files/ace"* "$user_data/files/ace_"*
    wipe "$user_data/files/turing"* "$user_data/files/qimei"*
    wipe "$user_data/files/tlog"* "$user_data/files/tp2"* "$user_data/files/tersafe"*
    wipe "$user_data/files/ace_log"* "$user_data/files/acelog"*
    find "$user_data/files" -maxdepth 2 -type f \
        \( -iname '*.dmp' -o -iname '*.stack' -o -iname '*.trace' \
           -o -iname '*crash*.log' -o -iname '*.pcap' -o -iname '*.cap' \) \
        -delete 2>/dev/null

    # 保留 UE4Game 工程目录，清空其余（含隐藏文件）
    if [ -d "$user_data/files/UE4Game" ]; then
        clear_dir_contents "$user_data/files" "UE4Game"
        wipe "$user_data/files/UE4Game/$proj/Engine"
        wipe "$user_data/files/UE4Game/$proj/Manifest_UFSFiles_Android.txt"
        # 兼容 <Project>/<Project>/Saved 与 <Project>/Saved 两种层级
        local root
        for root in "$user_data/files/UE4Game/$proj" "$user_data/files/UE4Game/$proj/$proj"; do
            [ -d "$root" ] || continue
            wipe "$root/Config"
            wipe "$root/Intermediate"
            wipe "$root/Binaries"
            wipe "$root/DerivedDataCache"
            # v2.5：Saved 整目录重置（Logs/Crashes/Puffer/Config/随机名缓存）
            wipe "$root/Saved"
        done
    else
        clear_dir_contents "$user_data/files" ""
    fi

    # ---- /storage/emulated/<uid>/Android/data/... ----
    if [ -d "$user_storage" ]; then
        wipe "$user_storage/cache"
        # 安装包下发目录：按前缀清任意版本号
        wipe "$user_storage/files/App."*
        # 下载断点/续传坐标分片
        wipe "$user_storage/files"/*.tmp "$user_storage/files"/*.part \
               "$user_storage/files"/*.patch "$user_storage/files"/*.download \
               "$user_storage/files"/*.crdownload "$user_storage/files"/*.downloading 2>/dev/null
        wipe "$user_storage/files/env"
        wipe "$user_storage/files/GVoiceCache"
        wipe "$user_storage/files/midas"
        wipe "$user_storage/files/pixui"
        wipe "$user_storage/files/tbslog"
        wipe "$user_storage/files/tencent"
        wipe "$user_storage/files/TGPA"
        wipe "$user_storage/files/VulkanProgramBinaryCache"
        wipe "$user_storage/files/ace"* "$user_storage/files/turing"* "$user_storage/files/qimei"*
        wipe "$user_storage/files"/*.pcap "$user_storage/files"/*.cap
        # v2.5：外部 UE4 Saved 整目录重置（兼容两种层级）
        local eroot
        for eroot in "$user_storage/files/UE4Game/$proj" "$user_storage/files/UE4Game/$proj/$proj"; do
            [ -d "$eroot" ] && wipe "$eroot/Saved"
        done
        wipe "$user_storage/files/.system_android_l2"
    fi

    # ---- 安装包下发/热更坐标缓存（UE4 Puffer：热更下发的加密 pak 与偏移表）----
    wipe "$user_data/files/UE4Game/$proj/$proj/Saved/Puffer"
    wipe "$user_storage/files/UE4Game/$proj/$proj/Saved/Puffer"
    # 版本化安装包下发目录（任意版本号）
    wipe "$user_data/files/App."*
    # ACE/迷雾 设备加密下发缓存泛化（覆盖未来新增变体）
    wipe "$user_data/files/ace_"* "$user_data/app_turing"*
    log_ok "用户 $uid 安装包下发/坐标缓存已清理"

    # 整体清除 OBB / 数据 / 媒体资源，确保不是只清缓存
    wipe_game_resources "$uid"

    # ---- 修改该用户的 settings_ssaid.xml ----
    modify_user_ssaid "$uid"

    local kb_after=$(du_kb "$user_data")
    [ -d "$user_storage" ] && kb_after=$(( kb_after + $(du_kb "$user_storage") ))
    FREED_KB=$(( FREED_KB + ${kb_before:-0} - ${kb_after:-0} ))
    log_ok "用户 $uid 清理完成（累计释放 $((FREED_KB / 1024)) MB）"
}

# --------------------------------------------------
# 1.1 全局封号日志 / ACE 残留 / 清理后审计（v2.5）
# --------------------------------------------------
clean_global_traces() {
    local f
    for f in /data/local/tmp/ace* /data/local/tmp/turing* /data/local/tmp/tss* \
             /data/local/tmp/tersafe* /data/local/tmp/tp2* /data/local/tmp/*pubgm*; do
        [ -e "$f" ] || continue
        case "$f" in *.sh) continue;; esac
        [ "$f" = "$LOGFILE" ] && continue
        wipe "$f"
    done
    wipe /data/data/log/tp2.log /data/data/log/tlog.log
    wipe /data/local/tmp/*.pcap /data/local/tmp/*.cap /data/local/tmp/*.pcapng
    rm -f /data/local/tmp/qson_dfm_boot.log 2>/dev/null
    logcat -b all -c 2>/dev/null || logcat -c 2>/dev/null
    log_ok "全局 ACE/崩溃日志残留已清理"
}

clean_ban_logs() {
    local pat="$PKG|PUBG|ShadowTrackerExtra|tersafe|turing|qimei|ace_shell"
    local f n=0
    for f in $(find /data/anr /data/tombstones /data/system/dropbox \
        -maxdepth 1 -type f -mtime -30 -size -5M 2>/dev/null); do
        if file_contains "$f" "$pat"; then
            rm -f "$f" 2>/dev/null && n=$((n + 1))
        fi
    done
    find /data/data/log -maxdepth 1 -type f \
        \( -iname '*ace*' -o -iname '*tersafe*' -o -iname '*tp2*' -o -iname '*tlog*' \) \
        -delete 2>/dev/null
    log_ok "封号/崩溃日志已清 ${n} 个"
}

audit_residuals() {
    local out="/data/local/tmp/pubgm_residual.log"
    : > "$out" 2>/dev/null
    local d
    for d in "/data/data/$PKG" "/data/user_de/0/$PKG" "/storage/emulated/0/Android/data/$PKG"; do
        [ -d "$d" ] || continue
        echo "== $d ==" >> "$out"
        find "$d" -type f 2>/dev/null | head -80 >> "$out"
    done
    echo "== ban/risk/isolate markers ==" >> "$out"
    for d in "/data/data/$PKG" "/data/user_de/0/$PKG" "/storage/emulated/0/Android/data/$PKG"; do
        [ -d "$d" ] || continue
        find "$d" -maxdepth 4 -type f \
            \( -iname '*ban*' -o -iname '*forbid*' -o -iname '*punish*' \
               -o -iname '*observe*' -o -iname '*risk*' -o -iname '*blacklist*' \
               -o -iname '*restrict*' -o -iname '*isolate*' -o -iname '*freeze*' \) \
            2>/dev/null | head -60 >> "$out"
    done
    echo "== network ==" >> "$out"
    echo "http_proxy=$(settings get global http_proxy 2>/dev/null)" >> "$out"
    ls -1 /data/local/tmp 2>/dev/null | grep -Ei 'frida|pcap|tcpdump|proxy|mitm' | head -30 >> "$out"
    log_ok "残留审计已写入 $out"
}

# --------------------------------------------------
# 2. 修改单个用户的 settings_ssaid.xml（备份 + 转换双写法 + 格式保持）
# --------------------------------------------------
modify_user_ssaid() {
    local uid="$1"
    local ssaid="/data/system/users/$uid/settings_ssaid.xml"
    [ ! -f "$ssaid" ] && { log_warn "用户 $uid 无 ssaid 文件"; return; }

    command -v abx2xml >/dev/null 2>&1 || { log_warn "缺少 abx2xml，跳过修改"; return; }
    command -v xml2abx >/dev/null 2>&1 || { log_warn "缺少 xml2abx，跳过修改"; return; }

    # 先备份到 /data/local/tmp（应用不可读），避免高权限扫描把原机 AID 再捡回去
    cp -f "$ssaid" "/data/local/tmp/qson_ssaid_$uid.bak" 2>/dev/null
    chmod 600 "/data/local/tmp/qson_ssaid_$uid.bak" 2>/dev/null
    rm -f "$ssaid.bak" 2>/dev/null

    # ABX → XML：优先"指定输出文件"写法，失败再试 -i 就地转换
    local tmpx="$ssaid.xml"
    rm -f "$tmpx" 2>/dev/null
    abx2xml "$ssaid" "$tmpx" 2>/dev/null
    if [ -s "$tmpx" ]; then
        cp -f "$tmpx" "$ssaid" 2>/dev/null
        rm -f "$tmpx" 2>/dev/null
    else
        abx2xml -i "$ssaid" 2>/dev/null
        if ! head -c 16 "$ssaid" 2>/dev/null | grep -q '<'; then
            log_warn "用户 $uid ABX 转换失败，跳过 ssaid 修改"
            return
        fi
    fi

    local old_userkey=$(xml_get "$ssaid" 'userkey')
    local old_pkg=$(xml_get "$ssaid" "$PKG")

    if [ -n "$old_userkey" ]; then
        # 保持系统原有的小写 hex 格式
        local new_userkey=$(rnd_hex 32)
        sed -i "s#$old_userkey#$new_userkey#g" "$ssaid"
        log_ok "用户 $uid userkey → $new_userkey"
    fi

    if [ -n "$old_pkg" ]; then
        local new_pkg=$(rnd_hex 16)
        sed -i "s#$old_pkg#$new_pkg#g" "$ssaid"
        log_ok "用户 $uid $PKG AID → $new_pkg"
    fi

    # XML → ABX：同样的双写法兼容
    local tmpb="$ssaid.bin"
    rm -f "$tmpb" 2>/dev/null
    xml2abx "$ssaid" "$tmpb" 2>/dev/null
    if [ -s "$tmpb" ]; then
        cp -f "$tmpb" "$ssaid" 2>/dev/null
        rm -f "$tmpb" 2>/dev/null
    else
        xml2abx -i "$ssaid" 2>/dev/null
        if head -c 8 "$ssaid" 2>/dev/null | grep -q 'ABX'; then
            :
        else
            log_warn "用户 $uid XML→ABX 回写失败，可从 /data/local/tmp/qson_ssaid_$uid.bak 还原"
        fi
    fi
}

# --------------------------------------------------
# 3. 全局设备标识修改（只执行一次）
#    说明：resetprop 只影响 getprop/属性读取路径，
#    对走 binder 读 modem 的 IMEI/MEID 无效，属已知限制。
# --------------------------------------------------
modify_global_identity() {
    log_info "开始修改全局设备标识..."

    # 序列号
    local old=$(getprop ro.serialno)
    local new=$(rnd_num 12)
    resetprop ro.serialno "$new"
    resetprop ro.boot.serialno "$new"
    resetprop ro.boot.serial "$new"
    log_ok "序列号: $old → $new"

    # Android ID
    old=$(settings get secure android_id)
    new=$(rnd_hex 16)
    settings put secure android_id "$new"
    log_ok "Android ID: $old → $new"

    # Build ID
    old=$(getprop ro.build.id)
    new="UKQ1.$(rnd_num 5 | sed 's/^0*//;s/^$/0/').001"
    resetprop ro.build.id "$new"
    resetprop ro.build.display.id "$new"
    log_ok "Build ID: $old → $new"

    # CPU ID
    old=$(getprop ro.boot.cpuid)
    new="0x00000$(rnd_hex 11)"
    resetprop ro.boot.cpuid "$new"
    log_ok "CPU ID: $old → $new"

    # MEID（15 位数字）
    old=$(getprop ro.ril.oem.meid)
    new=$(rnd_num 15)
    resetprop ro.ril.oem.meid "$new"
    log_ok "MEID: $old → $new"

    # 广告 ID
    old=$(settings get global ad_aaid)
    new=$(cat /proc/sys/kernel/random/uuid)
    settings put global ad_aaid "$new"
    log_ok "广告ID: $old → $new"

    # UUIDs
    new=$(cat /proc/sys/kernel/random/uuid)
    settings put global gcbooster_uuid "$new"
    settings put global extm_uuid "$new"
    settings put system key_mqs_uuid "$new"
    settings put system local_uuid "$new"
    log_ok "UUID 已更新"

    # OAID / VAID
    [ -f "/data/system/oaid_persistence_0" ] && {
        rnd_hex 16 > /data/system/oaid_persistence_0
        log_ok "OAID 已更新"
    }
    [ -f "/data/system/vaid_persistence_platform" ] && {
        rnd_hex 16 > /data/system/vaid_persistence_platform
        log_ok "VAID 已更新"
    }

    # 指纹（逐位随机）
    old=$(getprop ro.build.fingerprint)
    [ -n "$old" ] && {
        new=$(rand_digits_in "$old")
        resetprop ro.build.fingerprint "$new"
        log_ok "指纹已更新"
    }

    # IMEI 属性（带 Luhn 校验位的合法 15 位；注意：只影响 getprop 读取路径）
    for prop in $(getprop | grep imei | awk -F '[][]' '{print $2}'); do
        old=$(getprop "$prop")
        if [ $(echo "$old" | wc -c) -ge 15 ]; then
            new=$(gen_imei)
            resetprop "$prop" "$new"
            log_ok "IMEI $prop → $new"
        fi
    done

    # MAC 地址
    modify_mac

    # inotify 调整
    echo 16384 > /proc/sys/fs/inotify/max_queued_events
    echo 128 > /proc/sys/fs/inotify/max_user_instances
    echo 8192 > /proc/sys/fs/inotify/max_user_watches
    log_ok "inotify 参数已调整"

    # 清除 iptables
    iptables -F; iptables -X; iptables -Z; iptables -t nat -F
    log_ok "iptables 规则已清除"

    # 刷新网络（飞行模式切换）
    settings put global airplane_mode_on 1
    am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true
    sleep 2
    settings put global airplane_mode_on 0
    am broadcast -a android.intent.action.AIRPLANE_MODE --ez state false
    log_ok "网络已刷新"

    # v2.5 身份固化：不固化的话重启后 resetprop 全部还原，HIT/ACE 又读到原机指纹
    persist_identity

    log_ok "全局标识修改完成"
}

# --------------------------------------------------
# 3.1 身份固化（v2.5）：与三角洲共用一套设备身份
# --------------------------------------------------
persist_identity() {
    [ "$PERSIST_IDENTITY" = "1" ] || { log_warn "PERSIST_IDENTITY=0，跳过身份固化"; return 0; }
    mkdir -p "$IDENT_DIR" 2>/dev/null
    chmod 700 "$IDENT_DIR" 2>/dev/null

    local serial serial_boot build_id display_id cpuid meid fingerprint mac oaid vaid
    serial=$(getprop ro.serialno)
    serial_boot=$(getprop ro.boot.serialno)
    build_id=$(getprop ro.build.id)
    display_id=$(getprop ro.build.display.id)
    cpuid=$(getprop ro.boot.cpuid)
    meid=$(getprop ro.ril.oem.meid)
    fingerprint=$(getprop ro.build.fingerprint)
    mac=$(cat /sys/class/net/wlan0/address 2>/dev/null)
    oaid=$(cat /data/system/oaid_persistence_0 2>/dev/null)
    vaid=$(cat /data/system/vaid_persistence_platform 2>/dev/null)

    local imei_list="" p v
    for p in $(getprop | grep imei | awk -F '[][]' '{print $2}'); do
        v=$(getprop "$p")
        [ ${#v} -ge 15 ] && imei_list="$imei_list $p=$v"
    done

    {
        echo "# QSON 设备身份固化配置（通用，pubgm_clean.sh 更新）"
        echo "# 删除本文件与两个开机脚本即可恢复原始身份"
        echo "serial='$serial'"
        echo "serial_boot='$serial_boot'"
        echo "build_id='$build_id'"
        echo "display_id='$display_id'"
        echo "cpuid='$cpuid'"
        echo "meid='$meid'"
        echo "fingerprint='$fingerprint'"
        echo "mac='$mac'"
        echo "oaid='$oaid'"
        echo "vaid='$vaid'"
        echo "imei_list='$imei_list'"
        echo "persist_mac='$PERSIST_MAC'"
    } > "$IDENT_CONF"
    chmod 600 "$IDENT_CONF"

    local pf="/data/adb/post-fs-data.d"
    mkdir -p "$pf" 2>/dev/null
    if [ -d "$pf" ]; then
        cat > "$pf/qson_dfm_props.sh" <<'EOS'
#!/system/bin/sh
# QSON 设备身份固化（props，zygote 之前；通用）
CONF=/data/adb/qson_dfm/identity.conf
[ -f "$CONF" ] || exit 0
. "$CONF"
LOG=/data/local/tmp/qson_dfm_boot.log
RP=$(command -v resetprop 2>/dev/null)
if [ -z "$RP" ]; then
    for rp in /data/adb/magisk/resetprop /data/adb/ksu/bin/resetprop /data/adb/ap/bin/resetprop; do
        [ -x "$rp" ] && { RP="$rp"; break; }
    done
fi
[ -n "$RP" ] || { echo "[$(date)] no resetprop" >> "$LOG" 2>/dev/null; exit 0; }
echo "[$(date)] props apply" >> "$LOG" 2>/dev/null
[ -n "$serial" ] && "$RP" ro.serialno "$serial"
[ -n "$serial_boot" ] && "$RP" ro.boot.serialno "$serial_boot"
[ -n "$build_id" ] && "$RP" ro.build.id "$build_id"
[ -n "$display_id" ] && "$RP" ro.build.display.id "$display_id"
[ -n "$cpuid" ] && "$RP" ro.boot.cpuid "$cpuid"
[ -n "$meid" ] && "$RP" ro.ril.oem.meid "$meid"
[ -n "$fingerprint" ] && "$RP" ro.build.fingerprint "$fingerprint"
for kv in $imei_list; do
    p=${kv%%=*}; v=${kv#*=}
    [ -n "$p" ] && "$RP" "$p" "$v"
done
EOS
        chmod 755 "$pf/qson_dfm_props.sh"
        log_ok "props 固化已安装：$pf/qson_dfm_props.sh"
    else
        log_warn "无 $pf，props 固化未安装（标识重启后会还原）"
    fi

    local sd="/data/adb/service.d"
    mkdir -p "$sd" 2>/dev/null
    if [ -d "$sd" ]; then
        cat > "$sd/qson_dfm_identity.sh" <<'EOS'
#!/system/bin/sh
# QSON 设备身份固化（OAID/MAC，开机后；通用）
CONF=/data/adb/qson_dfm/identity.conf
[ -f "$CONF" ] || exit 0
. "$CONF"
LOG=/data/local/tmp/qson_dfm_boot.log
i=0
while [ $i -lt 60 ]; do
    [ "$(getprop sys.boot_completed)" = "1" ] && break
    i=$((i + 1)); sleep 2
done
[ -n "$oaid" ] && [ -f /data/system/oaid_persistence_0 ] && printf '%s' "$oaid" > /data/system/oaid_persistence_0
[ -n "$vaid" ] && [ -f /data/system/vaid_persistence_platform ] && printf '%s' "$vaid" > /data/system/vaid_persistence_platform
if [ "$persist_mac" = "1" ] && [ -n "$mac" ]; then
    i=0
    while [ $i -lt 30 ]; do
        [ -e /sys/class/net/wlan0 ] && break
        i=$((i + 1)); sleep 2
    done
    if [ -e /sys/class/net/wlan0 ]; then
        ifconfig wlan0 down 2>/dev/null
        ifconfig wlan0 hw ether "$mac" 2>/dev/null
        ifconfig wlan0 up 2>/dev/null
    fi
fi
echo "[$(date)] identity apply done" >> "$LOG" 2>/dev/null
EOS
        chmod 755 "$sd/qson_dfm_identity.sh"
        log_ok "OAID/MAC 固化已安装：$sd/qson_dfm_identity.sh"
    else
        log_warn "无 $sd，settings/MAC 固化未安装"
    fi

    log_ok "设备身份已固化（重启后保持同一台新设备）"
}

# --------------------------------------------------
# 4. 修改 MAC 地址（首字节强制本地管理单播 0x?2/6/a/e）
# --------------------------------------------------
modify_mac() {
    local mac_file="/sys/class/net/wlan0/address"
    [ ! -f "$mac_file" ] && return
    local old=$(cat "$mac_file")
    # 首字节低 2 位固定 10：本地管理 + 单播，避免生成组播 MAC 导致 WiFi 异常
    local hi=$(tr -dc '0-9a-f' < /dev/urandom | head -c 1)
    local lo=$(echo "2 6 a e" | tr ' ' '\n' | shuf -n 1 2>/dev/null)
    [ -z "$lo" ] && lo=$(echo "26ae" | cut -c$((RANDOM % 4 + 1)))
    local rest=$(tr -dc '0-9a-f' < /dev/urandom | head -c 10)
    local new="${hi}${lo}:$(echo "$rest" | cut -c1-2):$(echo "$rest" | cut -c3-4):$(echo "$rest" | cut -c5-6):$(echo "$rest" | cut -c7-8):$(echo "$rest" | cut -c9-10)"
    svc wifi disable
    ifconfig wlan0 down
    sleep 1
    ifconfig wlan0 hw ether "$new"
    local tmp="/data/local/tmp/mac_addr"
    echo "$new" > "$tmp"
    mount --bind "$tmp" "$mac_file"
    ifconfig wlan0 up
    svc wifi enable
    log_ok "MAC地址: $old → $new"
}

# --------------------------------------------------
# 5. 系统优化
# --------------------------------------------------
system_optimize() {
    log_info "执行系统优化..."
    echo "100" > /proc/sys/vm/swappiness
    echo "500" > /proc/sys/vm/dirty_writeback_centisecs
    echo "1000" > /proc/sys/vm/dirty_expire_centisecs
    echo "3" > /proc/sys/vm/drop_caches
    echo "0" > /proc/sys/net/ipv4/tcp_timestamps
    echo "1" > /proc/sys/net/ipv4/tcp_tw_reuse
    echo "1" > /proc/sys/net/ipv4/tcp_sack
    echo "1" > /proc/sys/net/ipv4/tcp_dsack
    log_ok "系统优化完成"
}

# --------------------------------------------------
# 6. 重装游戏（split APK 多路径一并安装，--abi 已废弃只作回退）
# --------------------------------------------------
# --------------------------------------------------
# 6. 备份当前安装包（split APK 一并备份，供卸载后重装）
# --------------------------------------------------
prepare_reinstall_apk() {
    local dir="/data/local/tmp/qson_reinstall/$PKG"
    local paths p
    paths=$(pm path "$PKG" 2>/dev/null | sed 's/^package://')
    if [ -z "$paths" ]; then
        if find "$dir" -maxdepth 1 -type f -name '*.apk' 2>/dev/null | grep -q .; then
            log_warn "当前未安装 $PKG，沿用已有安装包备份"
            return 0
        fi
        log_warn "未找到 $PKG 安装包，稍后无法自动重装"
        return 1
    fi

    rm -rf "$dir"
    mkdir -p "$dir" 2>/dev/null || { log_err "无法创建重装备份目录 $dir"; return 1; }

    local i=0
    while IFS= read -r p; do
        [ -z "$p" ] && continue
        [ -f "$p" ] || {
            log_err "安装包路径不可读：$p"
            rm -rf "$dir"
            return 1
        }
        i=$((i + 1))
        cp -f "$p" "$dir/$i-$(basename "$p")" 2>/dev/null || {
            log_err "备份安装包失败：$p"
            rm -rf "$dir"
            return 1
        }
    done <<EOF
$paths
EOF

    chmod 644 "$dir"/*.apk 2>/dev/null
    local n=$(find "$dir" -maxdepth 1 -type f -name '*.apk' 2>/dev/null | wc -l)
    if [ "$n" -lt 1 ]; then
        log_err "安装包备份为空，稍后无法自动重装"
        rm -rf "$dir"
        return 1
    fi
    log_ok "安装包已备份：$n 个 APK（$dir）"
    return 0
}

# --------------------------------------------------
# 6.1 卸载 + 清除资源 + 重装（真正清空账号与资源）
# --------------------------------------------------
reinstall_game() {
    local dir="/data/local/tmp/qson_reinstall/$PKG"
    local apks
    apks=$(find "$dir" -maxdepth 1 -type f -name '*.apk' 2>/dev/null | sort)
    if [ -z "$apks" ]; then
        log_err "没有安装包备份，跳过卸载/重装"
        return 1
    fi

    local installed rc=0
    installed=$(pm path "$PKG" 2>/dev/null)
    if [ -n "$installed" ]; then
        log_info "卸载 $PKG（清空账号、数据与资源）..."
        am force-stop "$PKG" 2>/dev/null
        rc=1
        pm uninstall "$PKG" >/dev/null 2>&1 && rc=0
        if [ "$rc" != "0" ]; then
            pm uninstall --user 0 "$PKG" >/dev/null 2>&1 && rc=0
        fi
        if [ "$rc" != "0" ]; then
            log_err "卸载失败，未执行重装；请手动卸载 $PKG 后重跑"
            return 1
        fi
        if [ -n "$(pm path "$PKG" 2>/dev/null)" ]; then
            log_err "卸载后仍检测到 $PKG，未执行重装"
            return 1
        fi
        log_ok "卸载完成，账号与数据已清空"
    else
        log_info "当前未安装 $PKG，直接安装备份"
    fi

    # 卸载后再兜底清一次外部资源
    local uid=""
    for uid in $(ls /data/user/ 2>/dev/null | grep -E '^[0-9]+$'); do
        wipe_game_resources "$uid"
    done
    [ -z "$uid" ] && wipe_game_resources 0

    log_info "安装 $PKG（split APK 一并安装）..."
    local count=$(printf '%s\n' "$apks" | wc -l)
    local ok=0
    if [ "$count" -gt 1 ]; then
        pm install-multiple -r $apks >/dev/null 2>&1 && ok=1
        [ "$ok" = "0" ] && pm install-multiple $apks >/dev/null 2>&1 && ok=1
    else
        pm install -r "$apks" >/dev/null 2>&1 && ok=1
        [ "$ok" = "0" ] && pm install "$apks" >/dev/null 2>&1 && ok=1
    fi

    if [ "$ok" = "1" ] && [ -n "$(pm path "$PKG" 2>/dev/null)" ]; then
        # 防止系统自动备份把旧账号数据恢复回来
        pm clear "$PKG" >/dev/null 2>&1 || pm clear --user 0 "$PKG" >/dev/null 2>&1
        rm -rf "$dir"
        log_ok "重装完成：$PKG 已是全新安装，首次启动需重新登录并下载资源"
        return 0
    fi

    log_err "重装失败，安装包保留在 $dir，可手动安装"
    return 1
}

# --------------------------------------------------
# 7. 主流程
# --------------------------------------------------
main() {
    banner
    game_running_guard
    log_info "开始执行和平精英超级清理"

    step "确认游戏进程已退出"
    am force-stop "$PKG"
    log_ok "游戏进程已停止"



    step "清理用户数据与下发缓存"
    # 获取所有用户（遍历 /data/user/）
    local users=$(ls /data/user/ 2>/dev/null | grep -E '^[0-9]+$')
    [ -z "$users" ] && users="0"
    log_info "检测到用户: $users"

    for uid in $users; do
        clean_user "$uid"
    done

    # v2.5 封号日志/ACE 全局残留 + 清理后审计
    clean_global_traces
    clean_ban_logs
    audit_residuals

    # 全局修改（只一次）
    step "随机重置全局设备标识"
    modify_global_identity

    # 全局 DRMID 随机重置（随本次清理一并重置，重启后生效）
    step "随机重置全局 DRMID"
    reset_global_drmid

    # 系统优化
    step "系统参数优化"
    system_optimize

    # 固定重装游戏
    # 资源已清空，此时备份安装包占用最小；随后卸载并重装
    prepare_reinstall_apk

    step "卸载并重装游戏"
    local reinstall_rc=0
    reinstall_game || reinstall_rc=1

    # 收尾：SSAID/标识属性需重启后才完整生效
    print_summary
    if [ "$reinstall_rc" != "0" ]; then
        log_err "重装失败，已跳过自动重启；请查看日志或手动安装备份 APK"
        return 1
    fi
    if [ "$AUTO_REBOOT" = "1" ]; then
        log_info "SSAID/标识/DRMID 需重启后生效"
        countdown 3 "即将自动重启"
        svc power reboot
    else
        log_warn "AUTO_REBOOT=0，已跳过重启；注意 SSAID 修改需重启后才生效"
    fi
}

# ---- 全局 DRMID 随机重置（对接「伪装DrmID」模块 drmid_spoof） ----
# 模块原理：drmid_daemon 用 ptrace 把 libdrmid_hook.so 注入 Widevine DRM HAL
# 进程（android.hardware.drm*-service.widevine / mediadrmserver），改写
# deviceUniqueId 读取结果；配置在 /data/adb/drmid_spoof/：
#   drmid.hex=64位小写hex值 / mode=off|global|app / daemon.pid / hook_state
# 本函数只调用模块公开 CLI 或写其配置文件——不注入、不解包、不碰 TEE keybox。
reset_global_drmid() {
    local D=/data/adb/drmid_spoof
    local MOD=/data/adb/modules/drmid_spoof
    if [ -f "$MOD/drmid.sh" ]; then
        sh "$MOD/drmid.sh" random > /dev/null 2>&1
        sh "$MOD/drmid.sh" mode global > /dev/null 2>&1
        log_ok "DRMID 已随机重置（经模块 drmid.sh，global 模式，重启后生效）"
        return 0
    fi
    if [ -d "$D" ]; then
        local H=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
        if [ ${#H} -ne 64 ]; then
            log_fail "DRMID 随机源异常，跳过"
            return 1
        fi
        printf '%s' "$H" > "$D/drmid.hex"
        chmod 0600 "$D/drmid.hex"
        printf 'global' > "$D/mode"
        [ -f "$D/daemon.pid" ] && kill -HUP "$(cat "$D/daemon.pid" 2>/dev/null)" 2>/dev/null
        log_ok "DRMID 已随机重置（直写模块配置，global 模式，重启后生效）"
        return 0
    fi
    log_warn "DRMID：未检测到伪装DrmID模块，已跳过（TEE 内真实 ID 纯脚本无法修改）"
    return 1
}

# 执行（错误转存日志，不再整体吞掉）
main 2>>"$LOGFILE"
