.class public Lcom/qson/assistant/QsonRootTask;
.super Ljava/lang/Object;
.source "QsonRootTask.java"

# interfaces
.implements Ljava/lang/Runnable;

.field private final activity:Landroid/app/Activity;
.field private final command:Ljava/lang/String;
.field private final taskId:Ljava/lang/String;
.field private final webView:Landroid/webkit/WebView;

.method public constructor <init>(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lcom/qson/assistant/QsonRootTask;->activity:Landroid/app/Activity;

    iput-object p2, p0, Lcom/qson/assistant/QsonRootTask;->webView:Landroid/webkit/WebView;

    iput-object p3, p0, Lcom/qson/assistant/QsonRootTask;->taskId:Ljava/lang/String;

    iput-object p4, p0, Lcom/qson/assistant/QsonRootTask;->command:Ljava/lang/String;

    return-void
.end method

.method private static postJs(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 1

    if-eqz p0, :cond_ret

    if-eqz p1, :cond_ret

    new-instance v0, Lcom/qson/assistant/QsonUiEval;

    invoke-direct {v0, p1, p2}, Lcom/qson/assistant/QsonUiEval;-><init>(Landroid/webkit/WebView;Ljava/lang/String;)V

    invoke-virtual {p0, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    :cond_ret
    return-void
.end method

.method private static sendDone(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;I)V
    .locals 2

    new-instance v0, Ljava/lang/StringBuilder;

    invoke-direct {v0}, Ljava/lang/StringBuilder;-><init>()V

    const-string v1, "window.__qsonOnTaskDone && window.__qsonOnTaskDone('"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0, p2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v1, "',"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0, p3}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    const-string v1, ");"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-static {p0, p1, v0}, Lcom/qson/assistant/QsonRootTask;->postJs(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;)V

    return-void
.end method

.method private static sendLog(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V
    .locals 3

    :try_start_0
    const-string v0, "UTF-8"

    invoke-virtual {p3, v0}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object v0

    const/4 v1, 0x2

    invoke-static {v0, v1}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object v0

    new-instance v1, Ljava/lang/StringBuilder;

    invoke-direct {v1}, Ljava/lang/StringBuilder;-><init>()V

    const-string v2, "window.__qsonOnTaskLog && window.__qsonOnTaskLog('"

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v1, p2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v2, "','"

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v1, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v2, "');"

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-static {p0, p1, v0}, Lcom/qson/assistant/QsonRootTask;->postJs(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;)V
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    goto :cond_ret

    :catch_0
    move-exception v0

    :cond_ret
    return-void
.end method

.method public run()V
    .locals 7

    const/4 v6, -0x1

    :try_start_0
    const/4 v0, 0x3

    new-array v0, v0, [Ljava/lang/String;

    const/4 v1, 0x0

    const-string v2, "su"

    aput-object v2, v0, v1

    const/4 v1, 0x1

    const-string v2, "-c"

    aput-object v2, v0, v1

    const/4 v1, 0x2

    iget-object v2, p0, Lcom/qson/assistant/QsonRootTask;->command:Ljava/lang/String;

    aput-object v2, v0, v1

    new-instance v1, Ljava/lang/ProcessBuilder;

    invoke-direct {v1, v0}, Ljava/lang/ProcessBuilder;-><init>([Ljava/lang/String;)V

    const/4 v2, 0x1

    invoke-virtual {v1, v2}, Ljava/lang/ProcessBuilder;->redirectErrorStream(Z)Ljava/lang/ProcessBuilder;

    invoke-virtual {v1}, Ljava/lang/ProcessBuilder;->start()Ljava/lang/Process;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/Process;->getInputStream()Ljava/io/InputStream;

    move-result-object v1

    new-instance v2, Ljava/io/InputStreamReader;

    const-string v3, "UTF-8"

    invoke-direct {v2, v1, v3}, Ljava/io/InputStreamReader;-><init>(Ljava/io/InputStream;Ljava/lang/String;)V

    new-instance v1, Ljava/io/BufferedReader;

    invoke-direct {v1, v2}, Ljava/io/BufferedReader;-><init>(Ljava/io/Reader;)V

    :goto_read
    invoke-virtual {v1}, Ljava/io/BufferedReader;->readLine()Ljava/lang/String;

    move-result-object v2

    if-eqz v2, :cond_eof

    iget-object v3, p0, Lcom/qson/assistant/QsonRootTask;->activity:Landroid/app/Activity;

    iget-object v4, p0, Lcom/qson/assistant/QsonRootTask;->webView:Landroid/webkit/WebView;

    iget-object v5, p0, Lcom/qson/assistant/QsonRootTask;->taskId:Ljava/lang/String;

    invoke-static {v3, v4, v5, v2}, Lcom/qson/assistant/QsonRootTask;->sendLog(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V

    goto :goto_read

    :cond_eof
    invoke-virtual {v1}, Ljava/io/BufferedReader;->close()V

    invoke-virtual {v0}, Ljava/lang/Process;->waitFor()I

    move-result v6
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    goto :goto_done

    :catch_0
    move-exception v0

    invoke-virtual {v0}, Ljava/lang/Throwable;->getMessage()Ljava/lang/String;

    move-result-object v0

    if-nez v0, :cond_hasmsg

    const-string v0, "su execution failed (check root permission)"

    :cond_hasmsg
    iget-object v1, p0, Lcom/qson/assistant/QsonRootTask;->activity:Landroid/app/Activity;

    iget-object v2, p0, Lcom/qson/assistant/QsonRootTask;->webView:Landroid/webkit/WebView;

    iget-object v3, p0, Lcom/qson/assistant/QsonRootTask;->taskId:Ljava/lang/String;

    invoke-static {v1, v2, v3, v0}, Lcom/qson/assistant/QsonRootTask;->sendLog(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;Ljava/lang/String;)V

    :goto_done
    iget-object v0, p0, Lcom/qson/assistant/QsonRootTask;->activity:Landroid/app/Activity;

    iget-object v1, p0, Lcom/qson/assistant/QsonRootTask;->webView:Landroid/webkit/WebView;

    iget-object v2, p0, Lcom/qson/assistant/QsonRootTask;->taskId:Ljava/lang/String;

    invoke-static {v0, v1, v2, v6}, Lcom/qson/assistant/QsonRootTask;->sendDone(Landroid/app/Activity;Landroid/webkit/WebView;Ljava/lang/String;I)V

    return-void
.end method
