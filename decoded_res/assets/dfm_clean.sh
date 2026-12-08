#!/system/bin/sh

# ================================================================
# 三角洲行动 (com.tencent.tmgp.dfm) 超级清理脚本  修复版 v3.0
# 整合版 | 支持用户 0 / 10 / 999
# ----------------------------------------------------------------
# v2 修复清单（功能与区块顺序不变）：
#   1. files/ 清理的引号通配 bug（"$dir/*" 匹配不到任何文件）→ 按名遍历清理
#   2. UE4Game 保留逻辑重写（原 mv 改名手法与 . * 删除冲突）
#   3. 指纹随机化只改首位数字的 bug → 逐位随机
#   4. $RANDOM 值域只有 0-32767 → 改用 /dev/urandom
#   5. IMEI 无 Luhn 校验位（生成假号）→ 补校验位，15 位合法 IMEI
#   6. MAC 首字节可能生成组播地址（WiFi 起不来）→ 强制本地管理单播位
#   7. 删除写只读 sysfs 的无效语句
#   8. SSAID 转换改双写法兼容 + 备份 + userkey 保持小写 hex 格式
#   9. split APK 重装失败（多路径带换行）→ 全路径一次安装，--abi 回退
#  10. 日志称"自动重启"但没有重启命令 → 补真正的重启（可关），SSAID 重启才生效
#  11. 错误不再整体吞掉，转存日志便于排查
#  v2.1 撞号加固：
#  12. IMEI/指纹随机源从 awk srand($RANDOM+PID+时间) 改为纯 /dev/urandom
#      （busybox awk 的 srand 对字符串会数字化解析，种子熵可能只剩 15 位，
#        多人同机房/同秒跑会生成相同 IMEI 与指纹数字序列）
#  13. 序列号 8 位数字(1e8) → 12 位(1e12)，万人规模撞号概率从约 39% 降到 0.005%
#  v2.2 安装包下发/坐标缓存清理（迷雾3.0 设备加密下发的客户端落地残留）：
#  14. 热更下发缓存 Saved/Puffer（加密 pak + 文件偏移坐标表）→ 删除，游戏首次启动重新下发
#  15. 版本化安装包下发目录 App.* 泛化（原固定版本号对新版本无效）+ ACE/turing 下发缓存泛化
#      + 下载断点/续传坐标分片（*.tmp/*.part/*.patch/*.download）清理
#  v2.3 全局 DRMID 随机重置（对接「伪装DrmID」模块 drmid_spoof）：
#  16. 清理流程中自动随机重置全局 DRMID：优先调用模块 CLI（drmid.sh random + mode global）；
#      无 CLI 时直写模块配置（drmid.hex=64hex / mode=global）并 HUP 守护进程
#  17. 未安装该模块时如实跳过（Widevine 真实 deviceUniqueId 在 TEE keybox 内，纯 shell 改不了）
#      自动重启沿用 AUTO_REBOOT=1 默认开，重置后重启使 hook/服务重载生效
#  v2.4 终端可视化 UI（只改展示层，清理逻辑/区块顺序不动）：
#  18. 启动横幅 + 分步进度条（█░）+ 清理实时计数行 + 完成统计卡（残留项/释放存储/耗时）
#      非终端（重定向/日志）自动降级为纯文本，功能与输出关键串不变
#  v2.5 观察期设备标记专项（针对"无限观察期"）：
#  19. 身份固化：本次随机出来的序列号/BuildID/CPUID/MEID/指纹/IMEI/MAC/AndroidID/
#      AAID/OAID/VAID/UUID 全部写入 /data/adb/qson_dfm/identity.conf，
#      并安装两个开机脚本：
#        /data/adb/post-fs-data.d/qson_dfm_props.sh  → zygote 启动前 resetprop（Build.* 才真正变）
#        /data/adb/service.d/qson_dfm_identity.sh    → settings/OAID/MAC 等开机后套用
#      解决"清理时改了标识、一重启全部还原，ACE 又看到同一台设备→观察期永远清不掉"的根因。
#  20. 观察期标记残留专项：ACE/Turing/QIMEI 设备令牌缓存、Android/media 目录、
#      /sdcard/tencent 反作弊缓存、/data/local/tmp ACE 组件、dropbox/anr/tombstones 崩溃日志，
#      logcat 一并清空（观察期打标会复用这些本地缓存里的设备令牌）。
#  21. 序列号双路径（ro.serialno + ro.boot.serialno）、OAID/VAID 多路径覆盖；
#      MAC 改为"本次随机 + 开机复套"，不再一重启就回到原机 MAC。
#  说明：观察期是服务端按设备指纹打的标，脚本只能把"设备侧"变成一台新设备；
#        账号本身若已被打标，只能靠正常游戏/时间/客服解除，本地清不掉。
#  v2.6 加密下发标记全量清理（2026-12 最新一轮迷雾加密）：
#  22. pm clear 整包数据重置（DEEP_WIPE=1）：不依赖具体文件名，未来新增的
#      加密下发标记/随机名缓存一并清掉；失败自动回退逐项清理
#  23. UE4 Saved 整目录重置（CE + 外部存储）：Puffer、日志、缓存、随机名标记一锅端
#  24. /data/media 实体路径 + Android/media 双路径覆盖
#  25. 残留审计：清理后扫描 app data / user_de / 外部目录 / tmp，写入
#      /data/local/tmp/dfm_residual.log，下一轮换名也能第一时间看到新路径
#  26. 补清 ACE Java SDK 日志 /data/data/log/tp2.log、tlog.log 与 tmp 下
#      tersafe/tp2 组件（官方接入文档会在此落扫描结果/设备信息）
#  27. 原机 SSAID 备份从 /data/system 移到 /data/local/tmp（应用不可读），
#      避免高权限扫描把原始 AID 再捡回去
#  v2.7 封号日志/协议标记残留（2026-12）：
#  28. 新增 clean_ban_logs：按内容扫描 /data/anr、/data/tombstones、
#      /data/system/dropbox（30 天内、5MB 内），命中包名/DeltaForce/tersafe/
#      turing/qimei/ace_shell 的整文件删除；logcat 改为清空全部 buffer
#  29. 补清 app 数据内 tlog/tp2/tersafe/ace_log 与 *.dmp/*.stack/*.trace/*crash*.log
#  30. 残留审计新增 ban/forbid/punish/observe/risk/blacklist/restrict 文件名清单
#      与 /data/data/log、anr、tombstones、dropbox 剩余数量
#  说明：协议封号标记主要在服务端，本地没有公开固定路径；pm clear + 审计是
#        可靠做法。清日志不会解封，只能减少本地残留与隐私暴露。
#  v2.8 全量卸载重装（2026-12）：
#  31. 清空 app 数据 / OBB / Android/data / Android/media 后，pm uninstall 卸载游戏
#  32. 用卸载前备份的 base/split APK 重新安装，首次启动必须重新登录并重新下载资源
#  33. 移除登录态备份恢复逻辑，避免清理后仍自动登录旧账号
#  v2.9 本地净空校验与迷雾边界（2026-12）：
#  34. 重装后新增 verify_local_clean：校验 app 数据、user_de、Android/data|obb|media
#      是否还有文件，结果写入 /data/local/tmp/dfm_local_verify.log；有残留则不自动重启
#  35. 明确边界：迷雾3.0/动态加密是服务端按视野下发，封号/设备标记在服务端；
#      本地清理只能清账号数据与资源，不能清除服务端迷雾或封号记录，不再作虚假承诺
#  v3.0 游戏运行保护 + DAT 全量识别（2026-12）：
#  36. main() 入口新增 game_running_guard：目标游戏进程仍在运行（含后台）时
#      直接退出码 3，不 force-stop、不清理、不改任何数据。
#  37. 新增 clean_dat_all：扫描三角洲包数据与外部 data|media 目录下全部
#      *.dat（大小写不敏感），先写 /data/local/tmp/dfm_dat_hits_<uid>.log，
#      再逐个清理；不再依赖 ace_shell_di.dat / tdm_track.dat 等固定文件名。
# ================================================================

PKG="com.tencent.tmgp.dfm"
LOGFILE="/data/local/tmp/dfm_clean.log"
AUTO_REBOOT=1        # 1=跑完自动重启（SSAID 修改必须重启后才生效）；0=不重启
PERSIST_IDENTITY=1   # 1=把本次身份固化到开机脚本（重启后保持同一台"新设备"）
PERSIST_MAC=1        # 1=开机重新套用本次生成的 MAC（驱动不支持时自动失败，不影响开机）
DEEP_WIPE=1          # 1=先 pm clear 整包数据，未来新增的任意加密标记一并清掉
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


# --------------------------------------------------
# 0.1 终端 UI 层（v2.4）：进度条 / 实时清理计数 / 统计卡
#     只是"让清理看得见"，不改变任何清理行为
# --------------------------------------------------
C_RST='\033[0m'; C_B='\033[1m'; C_DIM='\033[2m'
C_CYAN='\033[36m'; C_GREEN='\033[32m'; C_YEL='\033[33m'
C_MAG='\033[35m'; C_BLUE='\033[34m'
TTY=0; [ -t 1 ] && TTY=1
CLEAN_CNT=0        # 已清理残留项计数
FREED_KB=0         # 释放存储（KB，du 前后差值累计）
LOCAL_CLEAN_RC=1   # 重装后的本地净空校验结果（0=通过）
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

# 判断文件内容是否命中（支持 .gz，二进制安全）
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
    say "${C_B}${C_MAG}║${C_RST}  ${C_B}三角洲行动 · 超级清理${C_RST}  ${C_DIM}v2.9${C_RST}"
    say "${C_B}${C_MAG}║${C_RST}  ${C_DIM}com.tencent.tmgp.dfm · root · 清本地账号/资源 · 卸载重装${C_RST}"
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
    say "${C_B}│${C_RST}   身份固化     ${C_GREEN}${C_B}$([ "$PERSIST_IDENTITY" = 1 ] && echo "已写入开机脚本" || echo "已跳过")${C_RST}"
    say "${C_B}│${C_RST}   本地净空     ${C_GREEN}${C_B}$([ "${LOCAL_CLEAN_RC:-1}" = "0" ] && echo "通过：无账号/资源文件" || echo "未通过，见 dfm_local_verify.log")${C_RST}"
    say "${C_B}│${C_RST}   迷雾/封号    服务端记录，本地无法清除"
    say "${C_B}│${C_RST}   恢复原机     删除 $IDENT_DIR + 两个开机脚本"
    say "${C_B}│${C_RST}   本次用时     ${C_B}${dur} 秒${C_RST}"
    say "${C_B}└───────────────────────────────────────${C_RST}"
    bar 100 "全部完成"
}

# --------------------------------------------------
# 0. 随机与解析工具（修复 #4 #5 #3）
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

# 把字符串里的每一位数字各自随机替换（修复只改首位的 bug）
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

# --------------------------------------------------
# v3.0 三角洲 DAT 全量识别：扫描游戏包目录与外部 data/media 目录下
# 所有 *.dat（大小写不敏感），先落清单再逐个删除，不再依赖固定文件名。
# --------------------------------------------------
clean_dat_all() {
    local uid="$1" root f list cnt=0
    list="/data/local/tmp/dfm_dat_hits_${uid}.log"
    : > "$list" 2>/dev/null
    for root in \
        "/data/user/$uid/$PKG" \
        "/data/user_de/$uid/$PKG" \
        "/storage/emulated/$uid/Android/data/$PKG" \
        "/storage/emulated/$uid/Android/media/$PKG" \
        "/data/media/$uid/Android/data/$PKG" \
        "/data/media/$uid/Android/media/$PKG"; do
        [ -d "$root" ] || continue
        find "$root" -type f -iname '*.dat' 2>/dev/null >> "$list"
    done
    cnt=$(wc -l < "$list" 2>/dev/null | tr -d ' ')
    [ -z "$cnt" ] && cnt=0
    if [ "$cnt" -gt 0 ]; then
        while IFS= read -r f; do
            [ -n "$f" ] && wipe "$f"
        done < "$list"
        log_ok "DAT 全量识别清理：命中 $cnt 个 .dat 文件（清单 $list）"
    else
        log_info "DAT 全量识别：未发现 .dat 残留"
    fi
}

clean_user() {
    local uid="$1"
    local user_data="/data/user/$uid/$PKG"
    local user_storage="/storage/emulated/$uid/Android/data/$PKG"

    # v3.0 先全量识别并清理 .dat（在 pm clear / 整目录 wipe 之前落清单）
    clean_dat_all "$uid"

    if [ ! -d "$user_data" ]; then
        log_warn "用户 $uid 未安装 $PKG，清理外部资源残留"
        wipe_game_resources "$uid"
        wipe "/data/user_de/$uid/$PKG"
        return
    fi

    log_info "清理用户 $uid ..."
    local kb_before=$(du_kb "$user_data")
    [ -d "$user_storage" ] && kb_before=$(( kb_before + $(du_kb "$user_storage") ))


    # v2.6 整包数据重置：不依赖具体文件名，未来新增的加密下发标记一并清掉
    if [ "$DEEP_WIPE" = "1" ]; then
        local pc=1
        if [ "$uid" = "0" ]; then
            pm clear "$PKG" >/dev/null 2>&1 || pm clear --user 0 "$PKG" >/dev/null 2>&1
            pc=$?
        else
            pm clear --user "$uid" "$PKG" >/dev/null 2>&1
            pc=$?
        fi
        if [ "$pc" = "0" ]; then
            log_ok "pm clear 完成：整包数据已重置"
        else
            log_warn "pm clear 不可用，回退手动逐项清理"
        fi
    fi

    # ---- /data/user/<uid>/com.tencent.tmgp.dfm ----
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
    wipe "$user_data/files/com.tencent.tmgp.dfm_core_godcmd_history"
    wipe "$user_data/files/libwbsafeedit_64.so"
    wipe "$user_data/files/login-identifier.txt"
    wipe "$user_data/files/tdm_counter"
    wipe "$user_data/files/tdm_track.dat"
    wipe "$user_data/files/TRI_CM_AUDIT"
    wipe "$user_data/files/tri_init"
    wipe "$user_data/app_cn.wsds.sdk.game.data"

    # 保留 UE4Game 工程目录，清空其余（含隐藏文件）——修复原引号通配不生效
    if [ -d "$user_data/files/UE4Game" ]; then
        clear_dir_contents "$user_data/files" "UE4Game"
        wipe "$user_data/files/UE4Game/DeltaForce/Engine"
        wipe "$user_data/files/UE4Game/DeltaForce/Manifest_UFSFiles_Android.txt"
        wipe "$user_data/files/UE4Game/DeltaForce/DeltaForce/Config"
        wipe "$user_data/files/UE4Game/DeltaForce/DeltaForce/Intermediate"
        # v2.6 整个 Saved 一并重置：Puffer/日志/缓存/新增加密标记都在这里，
        # 不再逐个猜文件名（新版本换名也能清到）
        wipe "$user_data/files/UE4Game/DeltaForce/DeltaForce/Saved"
    else
        clear_dir_contents "$user_data/files" ""
    fi

    # 设备加密存储（部分 SDK 把设备令牌/缓存写这里，普通 /data/user 清不到）
    [ -d "/data/user_de/$uid/$PKG" ] && wipe "/data/user_de/$uid/$PKG"

    # ---- /storage/emulated/<uid>/Android/data/... ----
    if [ -d "$user_storage" ]; then
        wipe "$user_storage/cache"
        # 安装包下发目录：按前缀清任意版本号（原固定版本号 App.1.201.37103.52 对新版本无效）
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
        # v2.6 外部存储整个 Saved 一并重置（含 Puffer/日志/新增加密缓存）
        wipe "$user_storage/files/UE4Game/DeltaForce/DeltaForce/Saved"
        wipe "$user_storage/files/.system_android_l2"
        wipe "$user_storage/files/nbavmc_unxqbih.dat"
        wipe "$user_storage/files/juscrkat.dat"
        wipe "$user_storage/files/HANYCJLZOEUS_TOKEN2.dat"
    fi

    # ---- 安装包下发/热更坐标缓存（v2.2 针对 迷雾3.0 设备加密下发的落地缓存）----
    # UE4 Puffer：热更下发的加密 pak 与文件偏移(坐标)表，删后游戏首次启动重新下发校验
    wipe "$user_data/files/UE4Game/DeltaForce/DeltaForce/Saved/Puffer"
    wipe "$user_storage/files/UE4Game/DeltaForce/DeltaForce/Saved/Puffer"
    # 版本化安装包下发目录（任意版本号）
    wipe "$user_data/files/App."*
    log_ok "用户 $uid 安装包下发/坐标缓存已清理"

    # ---- 观察期设备标记专项（v2.5）----
    # 观察期是服务端按"设备指纹"打的标；本地这些目录里的设备令牌/QIMEI/DFP
    # 会被 ACE 复用来认出同一台机器，不清掉的话改多少标识都会被拼回原设备。
    wipe "$user_data/app_ace"*
    wipe "$user_data/app_turing"*
    wipe "$user_data/files/ace"*
    wipe "$user_data/files/turing"*
    wipe "$user_data/files/qimei"*
    # v2.7 封号日志/崩溃转储（tlog/tp2/tersafe、*.dmp/*.stack/*.trace/*crash*.log）
    wipe "$user_data/files/tlog"* "$user_data/files/tp2"* "$user_data/files/tersafe"*
    wipe "$user_data/files/ace_log"* "$user_data/files/acelog"*
    find "$user_data/files" -maxdepth 2 -type f \
        \( -iname '*.dmp' -o -iname '*.stack' -o -iname '*.trace' -o -iname '*crash*.log' \) \
        -delete 2>/dev/null
    find "$user_data" -maxdepth 3 \( -iname '*qimei*' -o -iname '*turing*' \
        -o -iname '*ace_shell*' -o -iname '*.dfp' -o -iname '*dfp.dat' \) \
        -exec rm -rf {} + 2>/dev/null
    # Android 11+ 媒体目录 + /data/media 实体路径（部分 ROM 把 ACE/日志落这里）
    wipe "/storage/emulated/$uid/Android/media/$PKG" \
           "/data/media/$uid/Android/data/$PKG" \
           "/data/media/$uid/Android/media/$PKG"
    # 公共 Tencent 目录中的反作弊缓存（只清 ACE/反作弊，不动其它腾讯游戏数据）
    wipe "/storage/emulated/$uid/tencent/ace" \
           "/storage/emulated/$uid/tencent/turing" \
           "/storage/emulated/$uid/tencent/qimei"
    log_ok "用户 $uid 观察期设备令牌/反作弊缓存已清理"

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
# 2. 修改单个用户的 settings_ssaid.xml（修复 #8：备份 + 转换双写法 + 格式保持）
# --------------------------------------------------
modify_user_ssaid() {
    local uid="$1"
    local ssaid="/data/system/users/$uid/settings_ssaid.xml"
    [ ! -f "$ssaid" ] && { log_warn "用户 $uid 无 ssaid 文件"; return; }

    command -v abx2xml >/dev/null 2>&1 || { log_warn "缺少 abx2xml，跳过修改"; return; }
    command -v xml2abx >/dev/null 2>&1 || { log_warn "缺少 xml2abx，跳过修改"; return; }

    # 先备份，改坏了可手动 cp "$ssaid.bak" "$ssaid" 还原
    cp -f "$ssaid" "$ssaid.bak" 2>/dev/null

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
        # 保持系统原有的小写 hex 格式（原版大写不符合 ssaid 实际格式）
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
            log_warn "用户 $uid XML→ABX 回写失败，可从 $ssaid.bak 还原"
        fi
    fi

    # 原机 SSAID 备份移出 /data/system（避免高权限扫描把原始 AID 再捡回去）
    if [ -f "$ssaid.bak" ] && head -c 8 "$ssaid" 2>/dev/null | grep -q 'ABX'; then
        mv -f "$ssaid.bak" "/data/local/tmp/qson_ssaid_$uid.bak" 2>/dev/null
        chmod 600 "/data/local/tmp/qson_ssaid_$uid.bak" 2>/dev/null
        log_ok "原 SSAID 备份已移至 /data/local/tmp/qson_ssaid_$uid.bak"
    fi
}

# --------------------------------------------------
# 3. 全局设备标识修改（只执行一次）
#    说明：resetprop 只影响 getprop/属性读取路径，
#    对走 binder 读 modem 的 IMEI/MEID 无效，属已知限制。
# --------------------------------------------------
modify_global_identity() {
    log_info "开始修改全局设备标识..."

    # 序列号（ro.serialno / ro.boot.serialno 双路径，ACE 两处都会读）
    local old=$(getprop ro.serialno)
    local new=$(rnd_num 12)
    resetprop ro.serialno "$new"
    resetprop ro.boot.serialno "$new" 2>/dev/null
    resetprop ro.boot.serial "$new" 2>/dev/null
    log_ok "序列号: $old → $new"

    # Android ID
    old=$(settings get secure android_id)
    new=$(rnd_hex 16)
    settings put secure android_id "$new"
    log_ok "Android ID: $old → $new"

    # Build ID
    old=$(getprop ro.build.id)
    local old_bid="$old"
    new="UKQ1.$(rnd_num 5 | sed 's/^0*//;s/^$/0/').001"
    local new_bid="$new"
    resetprop ro.build.id "$new"
    log_ok "Build ID: $old → $new"
    # 显示版本号若就是 Build ID，一并同步，避免 Build.DISPLAY 对不上
    case "$(getprop ro.build.display.id)" in
        *"$old_bid"*) resetprop ro.build.display.id "$new_bid" ;;
    esac

    # CPU ID
    old=$(getprop ro.boot.cpuid)
    new="0x00000$(rnd_hex 11)"
    resetprop ro.boot.cpuid "$new"
    log_ok "CPU ID: $old → $new"

    # MEID（15 位数字，原版 RANDOM 值域只有 0-32767 导致尾段几乎固定）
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

    # OAID / VAID（覆盖各家 ROM 的落盘路径，存在即重置）
    local oa
    for oa in /data/system/oaid_persistence_0 /data/system/oaid_persistence_10 \
              /data/system/oaid_persistence /data/vendor/oaid/oaid_persistence \
              /data/misc/oaid/oaid_persistence; do
        [ -f "$oa" ] && { rnd_hex 16 > "$oa"; log_ok "OAID 已更新（$oa）"; }
    done
    for oa in /data/system/vaid_persistence_platform /data/vendor/vaid/vaid_persistence_platform; do
        [ -f "$oa" ] && { rnd_hex 16 > "$oa"; log_ok "VAID 已更新（$oa）"; }
    done

    # 指纹（把指纹里内嵌的旧 Build ID 换成新值，避免 Build.ID 与
    # Build.FINGERPRINT 交叉比对不一致；换不到才退回逐位随机）
    old=$(getprop ro.build.fingerprint)
    [ -n "$old" ] && {
        new=""
        [ -n "$old_bid" ] && new=$(echo "$old" | awk -v oid="$old_bid" -v nid="$new_bid" '{
            i=index($0,oid)
            if(i>0) print substr($0,1,i-1) nid substr($0,i+length(oid)); else print ""
        }')
        [ -z "$new" ] && new=$(rand_digits_in "$old")
        resetprop ro.build.fingerprint "$new"
        log_ok "指纹已更新（同步 Build ID）"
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

    # v2.5 身份固化：不固化的话下一次重启 resetprop 全部还原，
    # ACE 又读到原机标识，观察期就会"永远清不掉"
    persist_identity

    log_ok "全局标识修改完成"
}

# --------------------------------------------------
# 3.1 身份固化（v2.5）：把本次生成的身份写成开机脚本
#     props 必须在 zygote 之前（post-fs-data.d）改，应用的 Build.* 才会变；
#     settings 本身落盘、SSAID 已改 XML，只需在开机后补 OAID/MAC（service.d）。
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
        echo "# QSON 三角洲身份固化配置（dfm_clean.sh 生成）"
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
# QSON 三角洲身份固化（props，zygote 之前；由 dfm_clean.sh 安装）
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
# QSON 三角洲身份固化（OAID/MAC，开机后；由 dfm_clean.sh 安装）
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
# 4. 修改 MAC 地址（修复 #6 #7：首字节强制本地管理单播 0x?2/6/a/e，
#    删除写只读 sysfs 的无效语句）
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
# 5. 系统优化（删除无意义的 echo 0 > drop_caches）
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
# 6.0 本地净空校验（v2.9）
#   重装后确认账号数据/OBB/外部资源没有文件；有残留则不自动重启。
#   迷雾3.0/动态加密在服务端按视野下发，本地没有可删的“迷雾文件”；
#   这里只验证本地是否真的清空，不把服务端机制伪装成本地清理。
# --------------------------------------------------
verify_local_clean() {
    local out="/data/local/tmp/dfm_local_verify.log"
    local d n bad=0
    : > "$out" 2>/dev/null
    echo "== local clean verify $(date) ==" >> "$out"

    if [ -z "$(pm path "$PKG" 2>/dev/null)" ]; then
        echo "PACKAGE=missing" >> "$out"
        LOCAL_CLEAN_RC=1
        log_err "本地校验失败：$PKG 未安装"
        return 1
    fi
    echo "PACKAGE=installed" >> "$out"

    for d in "/data/user/0/$PKG" "/data/user_de/0/$PKG" \
             "/storage/emulated/0/Android/data/$PKG" \
             "/storage/emulated/0/Android/obb/$PKG" \
             "/storage/emulated/0/Android/media/$PKG" \
             "/data/media/0/Android/data/$PKG" \
             "/data/media/0/Android/obb/$PKG" \
             "/data/media/0/Android/media/$PKG"; do
        if [ -e "$d" ]; then
            n=$(find "$d" -type f 2>/dev/null | grep -v '/\.nomedia$' | wc -l)
            echo "$d files=$n" >> "$out"
            if [ "$n" -gt 0 ]; then
                bad=1
                find "$d" -type f 2>/dev/null | head -40 >> "$out"
            fi
        else
            echo "$d absent" >> "$out"
        fi
    done

    echo "== fog/encrypt filename hits ==" >> "$out"
    find "/data/user/0/$PKG" "/data/user_de/0/$PKG" \
         "/storage/emulated/0/Android/data/$PKG" \
         "/storage/emulated/0/Android/obb/$PKG" \
         "/storage/emulated/0/Android/media/$PKG" \
         -type f \( -iname '*fog*' -o -iname '*mist*' -o -iname '*mih*' \
         -o -iname '*puffer*' -o -iname '*encrypt*' -o -iname '*cipher*' \) \
         2>/dev/null | head -60 >> "$out"

    if [ "$bad" = "0" ]; then
        echo "LOCAL_CLEAN=1" >> "$out"
        LOCAL_CLEAN_RC=0
        log_ok "本地净空校验通过：账号数据/OBB/外部资源均无文件"
        return 0
    fi
    echo "LOCAL_CLEAN=0" >> "$out"
    LOCAL_CLEAN_RC=1
    log_warn "本地净空校验发现残留，详见 $out"
    return 1
}

# --------------------------------------------------
# 6.1 全局反作弊残留（v2.5）：tmp 组件 / 崩溃日志 / logcat
# --------------------------------------------------
clean_global_traces() {
    local f
    for f in /data/local/tmp/ace* /data/local/tmp/turing* /data/local/tmp/tss* \
             /data/local/tmp/tersafe* /data/local/tmp/tp2* /data/local/tmp/*dfm*; do
        [ -e "$f" ] || continue
        case "$f" in *.sh) continue;; esac
        [ "$f" = "$LOGFILE" ] && continue
        wipe "$f"
    done
    # ACE Java SDK 日志（官方接入文档：/data/data/log/tp2.log、tlog.log）
    wipe /data/data/log/tp2.log /data/data/log/tlog.log
    rm -rf /data/local/tmp/qson_dfm_boot.log 2>/dev/null
    logcat -c 2>/dev/null
    find /data/system/dropbox /data/anr /data/tombstones -maxdepth 1 \
        \( -iname "*dfm*" -o -iname "*$PKG*" \) -delete 2>/dev/null
    log_ok "全局反作弊残留/崩溃日志已清理"
}

# --------------------------------------------------
# 6.1.1 封号日志 / 协议标记残留（v2.7）
#   说明：协议封号标记主要在服务端，本地没有公开固定路径；
#   这里按内容清掉 ANR/tombstone/dropbox 中带包名/ACE 关键字的崩溃日志，
#   并清空 logcat 全部 buffer。清日志不会解封，只减少本地残留。
# --------------------------------------------------
clean_ban_logs() {
    local pat="$PKG|DeltaForce|tersafe|turing|qimei|ace_shell"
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
    logcat -b all -c 2>/dev/null
    log_ok "封号/崩溃日志已清 ${n} 个，logcat 全 buffer 已清空"
}

# --------------------------------------------------
# 6.2 残留审计（v2.6）：记录清理后仍存在的文件，便于发现新版本的新标记路径
# --------------------------------------------------
audit_residuals() {
    local out="/data/local/tmp/dfm_residual.log"
    : > "$out" 2>/dev/null
    local d
    for d in "/data/data/$PKG" "/data/user_de/0/$PKG" "/storage/emulated/0/Android/data/$PKG"; do
        [ -d "$d" ] || continue
        echo "== $d ==" >> "$out"
        find "$d" -type f 2>/dev/null | head -80 >> "$out"
    done
    echo "== /data/local/tmp ==" >> "$out"
    ls -1 /data/local/tmp 2>/dev/null | grep -Ei 'ace|turing|tss|dfm|qimei|puffer' | head -40 >> "$out"
    echo "== ban/risk markers ==" >> "$out"
    for d in "/data/data/$PKG" "/data/user_de/0/$PKG" "/storage/emulated/0/Android/data/$PKG"; do
        [ -d "$d" ] || continue
        find "$d" -maxdepth 4 -type f \
            \( -iname '*ban*' -o -iname '*forbid*' -o -iname '*punish*' \
               -o -iname '*observe*' -o -iname '*risk*' -o -iname '*blacklist*' \
               -o -iname '*restrict*' \) 2>/dev/null | head -60 >> "$out"
    done
    echo "== /data/data/log ==" >> "$out"
    ls -1 /data/data/log 2>/dev/null | head -40 >> "$out"
    for d in /data/anr /data/tombstones /data/system/dropbox; do
        [ -d "$d" ] && echo "$d: $(ls -1 "$d" 2>/dev/null | wc -l) files" >> "$out"
    done
    log_ok "残留审计已写入 $out"
}

# --------------------------------------------------
# 7. 主流程（修复 #10：真正执行重启，且可用 AUTO_REBOOT=0 关闭）
# --------------------------------------------------
main() {
    banner
    game_running_guard
    log_info "开始执行三角洲超级清理"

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

    # v2.5 全局反作弊残留（tmp/崩溃日志/logcat）
    clean_global_traces
    # v2.7 封号/协议标记日志（ANR/tombstone/dropbox 内容扫描 + logcat all）
    clean_ban_logs
    # v2.6 残留审计（只落日志，不影响清理）
    audit_residuals

    # 全局修改（只一次）
    step "随机重置全局设备标识"
    modify_global_identity

    # v2.3 全局 DRMID 随机重置（随本次清理一并重置，重启后生效）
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

    # v2.9 重装后本地净空校验：确认账号数据/OBB/外部资源没有残留
    step "本地净空校验"
    local verify_rc=0
    verify_local_clean || verify_rc=1

    # 收尾：SSAID/标识属性需重启后才完整生效
    print_summary
    if [ "$reinstall_rc" != "0" ] || [ "$verify_rc" != "0" ]; then
        log_err "重装或本地净空校验失败，已跳过自动重启；请查看日志或手动处理"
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

# ---- v2.3 全局 DRMID 随机重置（对接「伪装DrmID」模块 drmid_spoof） ----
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
