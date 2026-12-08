.class public Lcom/qson/assistant/MainActivity$QsonBridge;
.super Ljava/lang/Object;
.source "MainActivity.java"

.field final synthetic this$0:Lcom/qson/assistant/MainActivity;

.method constructor <init>(Lcom/qson/assistant/MainActivity;)V
    .locals 0

    iput-object p1, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public checkRoot()Z
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    invoke-static {}, Lcom/qson/assistant/QsonNativeHelper;->checkRoot()Z

    move-result v0

    return v0
.end method

.method public getBackendUrl()Ljava/lang/String;
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-virtual {v0}, Lcom/qson/assistant/MainActivity;->resolveBackendUrl()Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public getDeviceId()Ljava/lang/String;
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    :try_start_0
    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-virtual {v0}, Lcom/qson/assistant/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v0

    const-string v1, "android_id"

    invoke-static {v0, v1}, Landroid/provider/Settings$Secure;->getString(Landroid/content/ContentResolver;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    if-eqz v0, :cond_0

    return-object v0

    :catch_0
    move-exception v0

    :cond_0
    const-string v0, "unknown"

    return-object v0
.end method

.method public getPlatform()Ljava/lang/String;
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    const-string v0, "android-apk"

    return-object v0
.end method

.method public getAppVersionCode()I
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0}, Lcom/qson/assistant/QsonNativeHelper;->getAppVersionCode(Landroid/content/Context;)I

    move-result v0

    return v0
.end method

.method public getAppVersionName()Ljava/lang/String;
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0}, Lcom/qson/assistant/QsonNativeHelper;->getAppVersionName(Landroid/content/Context;)Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public launchPackage(Ljava/lang/String;)Z
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0, p1}, Lcom/qson/assistant/QsonNativeHelper;->launchPackage(Landroid/content/Context;Ljava/lang/String;)Z

    move-result v0

    return v0
.end method

.method public getSavedTgId()Ljava/lang/String;
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0}, Lcom/qson/assistant/QsonNativeHelper;->getSavedTgId(Landroid/content/Context;)Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public rebootDevice()Z
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    invoke-static {}, Lcom/qson/assistant/QsonNativeHelper;->rebootDevice()Z

    move-result v0

    return v0
.end method

.method public saveBase64File(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0, p1, p2}, Lcom/qson/assistant/QsonNativeHelper;->saveBase64ToDownloads(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public saveTgId(Ljava/lang/String;)V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-static {v0, p1}, Lcom/qson/assistant/QsonNativeHelper;->saveTgId(Landroid/content/Context;Ljava/lang/String;)V

    return-void
.end method

.method public startFlashModule(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    .locals 5
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    new-instance v1, Ljava/lang/StringBuilder;

    invoke-direct {v1}, Ljava/lang/StringBuilder;-><init>()V

    invoke-virtual {v1, p2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v2, ".zip"

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v1

    invoke-static {v0, v1, p3}, Lcom/qson/assistant/QsonNativeHelper;->writeInternalBase64(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v1

    invoke-virtual {v1}, Ljava/lang/String;->isEmpty()Z

    move-result v2

    if-eqz v2, :cond_ok

    const-string v0, "error"

    return-object v0

    :cond_ok
    new-instance v2, Ljava/lang/StringBuilder;

    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    const-string v3, "if command -v magisk >/dev/null 2>&1; then magisk --install-module "

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v3, "; elif command -v ksud >/dev/null 2>&1; then ksud module install "

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v3, "; elif command -v apd >/dev/null 2>&1; then apd module install "

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v3, "; else echo 'ERR: No Magisk/KernelSU/APatch CLI found'; exit 127; fi"

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v2

    invoke-static {p1}, Lcom/qson/assistant/QsonNativeHelper;->sanitizeName(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0}, Lcom/qson/assistant/MainActivity;->getWebView()Landroid/webkit/WebView;

    move-result-object v4

    new-instance v1, Lcom/qson/assistant/QsonRootTask;

    invoke-direct {v1, v0, v4, v3, v2}, Lcom/qson/assistant/QsonRootTask;-><init>(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V

    new-instance v0, Ljava/lang/Thread;

    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    const-string v0, "started"

    return-object v0
.end method

.method public startRootScript(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    .locals 5
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonBridge;->this$0:Lcom/qson/assistant/MainActivity;

    const-string v1, "qson_task.sh"

    invoke-static {v0, v1, p2}, Lcom/qson/assistant/QsonNativeHelper;->writeInternalText(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v1

    invoke-virtual {v1}, Ljava/lang/String;->isEmpty()Z

    move-result v2

    if-eqz v2, :cond_ok

    const-string v0, "error"

    return-object v0

    :cond_ok
    new-instance v2, Ljava/lang/StringBuilder;

    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    const-string v3, "chmod 755 "

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v3, " && /system/bin/sh "

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v2

    invoke-static {p1}, Lcom/qson/assistant/QsonNativeHelper;->sanitizeName(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v0}, Lcom/qson/assistant/MainActivity;->getWebView()Landroid/webkit/WebView;

    move-result-object v4

    new-instance v1, Lcom/qson/assistant/QsonRootTask;

    invoke-direct {v1, v0, v4, v3, v2}, Lcom/qson/assistant/QsonRootTask;-><init>(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V

    new-instance v0, Ljava/lang/Thread;

    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    const-string v0, "started"

    return-object v0
.end method
