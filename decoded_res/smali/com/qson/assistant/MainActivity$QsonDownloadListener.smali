.class public Lcom/qson/assistant/MainActivity$QsonDownloadListener;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/webkit/DownloadListener;

.field final synthetic this$0:Lcom/qson/assistant/MainActivity;

.method constructor <init>(Lcom/qson/assistant/MainActivity;)V
    .locals 0

    iput-object p1, p0, Lcom/qson/assistant/MainActivity$QsonDownloadListener;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onDownloadStart(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;J)V
    .locals 3

    :try_start_0
    invoke-static {p1}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;

    move-result-object v0

    new-instance v1, Landroid/content/Intent;

    const-string v2, "android.intent.action.VIEW"

    invoke-direct {v1, v2, v0}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V

    iget-object v2, p0, Lcom/qson/assistant/MainActivity$QsonDownloadListener;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-virtual {v2, v1}, Lcom/qson/assistant/MainActivity;->startActivity(Landroid/content/Intent;)V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    return-void

    :catch_0
    move-exception v0

    return-void
.end method
