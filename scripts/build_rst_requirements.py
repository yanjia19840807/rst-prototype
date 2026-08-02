#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate RST Requirements Confirmation Document (Word)."""

from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

MEDIA = Path("/tmp/rst_screenshots")
ASSETS = Path("/Users/yanjia/.cursor/projects/Users-yanjia-Code-cma-cgm-RST-Prototype/assets")
OUT = Path("/Users/yanjia/Code/cma-cgm/RST/Material/Right Sizing Tool 需求确认书.docx")


def set_run_font(run, name="微软雅黑", size=11, bold=False, color=None):
    run.bold = bold
    run.font.size = Pt(size)
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    if color is not None:
        run.font.color.rgb = color


def add_para(doc, text, *, size=11, bold=False, space_after=6, space_before=0, align=None, color=None):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    run = p.add_run(text)
    set_run_font(run, size=size, bold=bold, color=color)
    return p


def add_heading_cn(doc, text, level=1):
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        set_run_font(run, size={1: 16, 2: 14, 3: 12}.get(level, 11), bold=True)
    h.paragraph_format.space_before = Pt(14 if level == 1 else 10)
    h.paragraph_format.space_after = Pt(8)
    return h


def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(style="List Bullet")
    p.clear()
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.left_indent = Cm(0.75 + level * 0.5)
    run = p.add_run(text)
    set_run_font(run, size=10.5)
    return p


def add_numbered(doc, text):
    p = doc.add_paragraph(style="List Number")
    p.clear()
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run(text)
    set_run_font(run, size=10.5)
    return p


def add_table(doc, headers, rows, col_widths=None):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = ""
        p = hdr[i].paragraphs[0]
        run = p.add_run(h)
        set_run_font(run, size=10, bold=True)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shading = hdr[i]._element.get_or_add_tcPr()
        from docx.oxml import OxmlElement

        shd = OxmlElement("w:shd")
        shd.set(qn("w:fill"), "1F4E79")
        shd.set(qn("w:val"), "clear")
        shading.append(shd)
        for r in hdr[i].paragraphs[0].runs:
            r.font.color.rgb = RGBColor(255, 255, 255)

    for r_idx, row in enumerate(rows):
        cells = table.rows[r_idx + 1].cells
        for c_idx, val in enumerate(row):
            cells[c_idx].text = ""
            p = cells[c_idx].paragraphs[0]
            run = p.add_run(str(val))
            set_run_font(run, size=9.5)

    if col_widths:
        for row in table.rows:
            for i, w in enumerate(col_widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph()
    return table


def resolve_image(name):
    """Resolve image from media folder or absolute/assets path."""
    path = Path(name)
    if path.is_absolute() and path.exists():
        return path
    for base in (MEDIA, ASSETS):
        candidate = base / name
        if candidate.exists():
            return candidate
    return MEDIA / name


def add_image(doc, name, width_in=5.6, caption=None):
    path = resolve_image(name)
    if not path.exists():
        add_para(doc, f"[示意图缺失: {name}]", size=9, color=RGBColor(180, 0, 0))
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run()
    run.add_picture(str(path), width=Inches(width_in))
    if caption:
        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(8)
        r = cap.add_run(caption)
        set_run_font(r, size=9, color=RGBColor(89, 89, 89))


def add_req(doc, req_id, title, items, images=None):
    add_para(doc, f"{req_id} {title}", size=11, bold=True, space_before=8, space_after=4)
    for it in items:
        add_bullet(doc, it)
    if images:
        for img, cap in images:
            add_image(doc, img, caption=cap)


def build():
    doc = Document()

    # Page setup
    section = doc.sections[0]
    section.top_margin = Cm(2.2)
    section.bottom_margin = Cm(2.2)
    section.left_margin = Cm(2.4)
    section.right_margin = Cm(2.4)

    # ========== Cover ==========
    for _ in range(3):
        doc.add_paragraph()

    add_para(
        doc,
        "Right Sizing Tool（RST）",
        size=22,
        bold=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_after=8,
        color=RGBColor(31, 78, 121),
    )
    add_para(
        doc,
        "Web 端功能需求确认书",
        size=20,
        bold=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_after=28,
        color=RGBColor(31, 78, 121),
    )
    add_para(
        doc,
        "Requirements Confirmation Document",
        size=12,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_after=36,
        color=RGBColor(89, 89, 89),
    )

    meta = [
        ("文档编号", "RST-REQ-2026-001"),
        ("文档版本", "V1.1"),
        ("编制日期", "2026-07-31"),
        ("文档状态", "待确认"),
        ("适用范围", "RST Web Prototype / 正式需求基线确认"),
        ("编制依据", "最新 RST Web Prototype（App.tsx）界面与角色权限矩阵"),
    ]
    table = doc.add_table(rows=len(meta), cols=2)
    table.style = "Table Grid"
    for i, (k, v) in enumerate(meta):
        table.rows[i].cells[0].text = ""
        table.rows[i].cells[1].text = ""
        p0 = table.rows[i].cells[0].paragraphs[0]
        r0 = p0.add_run(k)
        set_run_font(r0, size=11, bold=True)
        p1 = table.rows[i].cells[1].paragraphs[0]
        r1 = p1.add_run(v)
        set_run_font(r1, size=11)
        table.rows[i].cells[0].width = Cm(3.5)
        table.rows[i].cells[1].width = Cm(12)
    doc.add_paragraph()

    add_para(
        doc,
        "说明：本文档以最新 Web Prototype 界面为基线，整理为可确认的功能需求，供业务方、产品与研发共同确认。确认后作为后续开发与验收的依据。截图均取自 2026-07-31 原型。",
        size=10,
        color=RGBColor(89, 89, 89),
        space_before=20,
    )

    doc.add_page_break()

    # ========== 1. 文档说明 ==========
    add_heading_cn(doc, "1. 文档目的与确认范围", 1)
    add_heading_cn(doc, "1.1 文档目的", 2)
    add_para(
        doc,
        "本需求确认书用于明确 Right Sizing Tool（以下简称 RST）Web 端各角色工作流、页面能力、关键业务规则与交付边界，作为需求冻结与验收对照依据。",
    )

    add_heading_cn(doc, "1.2 确认范围", 2)
    add_bullet(doc, "角色范围：Agent、Supervisor、Approver（Manager / Center Delivery Head / Local Transformation Head）、HO Governance。")
    add_bullet(doc, "功能范围：TMS 计时与明细、Toolkit/团队/节假日/Volume/Support 主数据、Exercise/Scenario 测算、提交审批、Approver 仓储与 Validation Workflow、HO 全球看板与对标。")
    add_bullet(doc, "不在本确认书范围：底层算法公式细节、外部系统接口协议（Timesheet/Shared KPI 等）的技术规范、非功能指标的最终 SLA。")

    add_heading_cn(doc, "1.3 角色定义", 2)
    add_table(
        doc,
        ["角色", "职责概述"],
        [
            ["Agent", "按 Toolkit / Subtask 记录 TMS Session，查询与维护本人 Session 明细（TMS-only）。"],
            ["Supervisor", "配置 Toolkit 与主数据，创建 Exercise / Scenario，完成测算并提交审批，跟踪审批与归档。"],
            ["Approver", "审批队列审阅决策；查看管辖范围 RST Repository、Support Repository、Validation Workflow。"],
            ["HO Governance", "查看全球完成率与老化、RST Repository、Support Repository、Benchmarking（不含 Validation Workflow）。"],
        ],
        col_widths=[3.5, 12],
    )

    # ========== 2. Agent ==========
    add_heading_cn(doc, "2. Agent 工作流需求", 1)

    add_req(
        doc,
        "REQ-AG-01",
        "TMS Session 记录页",
        [
            "页面包含四个区域：Current Toolkit、Today's Summary、Session、Timer。",
            "Current Toolkit：选择 Toolkit 后展示该 Toolkit 详细信息。",
            "Today's Summary：展示当日 Session 统计数据（含 Paused Sessions 等汇总）。",
            "Session：选择计时 Subtask，可选择性填写 Volume、Reference、Remarks；支持开始、暂停、结束计时。",
            "Timer：按秒刷新计时器。",
            "Start：开始计时；Pause：暂停计时；可通过 Paused Sessions 打开已暂停列表并恢复或删除。",
            "End：结束计时，Session 区域重置，记录进入 TMS List。",
        ],
        images=[
            ("image1.png", "图 2-1 TMS Session 记录页（示意）"),
            ("image2.png", "图 2-2 暂停 Session 列表（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-AG-02",
        "TMS 记录查询与维护",
        [
            "Agent 可查询属于本人的 Session 明细。",
            "Agent 可删除属于本人的 Session（需符合业务删除规则）。",
        ],
        images=[("image3.png", "图 2-3 Agent TMS 记录列表（示意）")],
    )

    # ========== 3. Supervisor ==========
    add_heading_cn(doc, "3. Supervisor 工作流需求", 1)

    add_heading_cn(doc, "3.1 工作空间与 Toolkit 配置", 2)

    add_req(
        doc,
        "REQ-SU-01",
        "首次登录未配置 Toolkit 引导",
        [
            "若当前工作空间未配置 Toolkit，Supervisor Workspace 须提示需先配置，才能继续后续工作流。",
            "可通过顶部 Setting 图标或页面 Manage Toolkit 按钮进入 Manage All Toolkits。",
        ],
        images=[("image4.png", "图 3-1 未配置 Toolkit 引导（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-02",
        "Manage All Toolkits",
        [
            "支持对全局 Toolkit 进行新增、编辑、删除。",
            "支持将某一 Toolkit 设置为 Current Toolkit。",
            "删除 Toolkit 时需二次确认；若删除的是当前 Toolkit，应清空当前设置并回到未配置状态。",
        ],
        images=[("image5.png", "图 3-2 Manage All Toolkits（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-03",
        "新增 / 编辑 Toolkit",
        [
            "填写 Toolkit 基础信息。",
            "可添加可选 Subtasks。",
            "选择 Shared KPI Scope Split 数据。",
            "保存后返回列表；选择 Toolkit 并 Confirm 后完成 Current Toolkit 设置。",
        ],
        images=[
            ("image6.png", "图 3-3 Add Toolkit（示意）"),
            ("image7.png", "图 3-4 Current Toolkit 设置成功（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-04",
        "Supervisor Workspace",
        [
            "顶部展示 Current Toolkit 详细信息。",
            "中部 Workspace modules 展示当前 Toolkit 下各模块数据统计。",
            "底部 RST Exercises 列表分三类：In Progress（测算中未提交）、Under Review（审批中）、Archived（已归档）。",
        ],
        images=[("image8.png", "图 3-5 Supervisor Workspace（示意）")],
    )

    add_heading_cn(doc, "3.2 主数据与模块页面", 2)

    add_req(
        doc,
        "REQ-SU-05",
        "RST Exercises 列表",
        [
            "展示与 Workspace 一致的练习数据，并支持更丰富的过滤条件。",
            "支持 Create New Exercise 创建新练习。",
        ],
        images=[("image9.png", "图 3-6 RST Exercises（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-06",
        "Team Setup",
        ["用于配置团队信息与相关参数。"],
        images=[("image10.png", "图 3-7 Team Setup（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-07",
        "Embedded TMS",
        ["支持查询、导出、删除 TMS 明细数据。"],
        images=[("image11.png", "图 3-8 Embedded TMS（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-08",
        "Production Support",
        ["支持 Workload Registry 的添加、删除与导出。"],
        images=[("image12.png", "图 3-9 Production Support（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-09",
        "Calendar And Holidays",
        ["支持节假日信息的添加与删除。"],
        images=[("image13.png", "图 3-10 Calendar And Holidays（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-10",
        "Volume Input",
        [
            "支持按月、日、时间段维护 Volume 数据。",
            "支持添加、删除与导入。",
        ],
        images=[
            ("image14.png", "图 3-11 Volume Input — 月（示意）"),
            ("image15.png", "图 3-12 Volume Input — 日（示意）"),
            ("image16.png", "图 3-13 Volume Input — 时段（示意）"),
        ],
    )

    add_heading_cn(doc, "3.3 Exercise / Scenario 测算", 2)

    add_req(
        doc,
        "REQ-SU-11",
        "创建 Exercise",
        [
            "点击 Create New Exercise 后，确认弹窗仅展示 Exercise No、Created、Toolkit 三项核心信息。",
            "确认后进入练习设置页：Exercise Info 展示基本信息；可快速查看 Toolkit Info。",
            "测算中可通过 Delete Exercise 删除练习数据；删除不级联删除已关联的其他模块主数据。",
        ],
        images=[
            ("image17.png", "图 3-14 创建练习确认（示意）"),
            ("image18.png", "图 3-15 练习设置页（示意）"),
            ("image19.png", "图 3-16 Toolkit 信息查看（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-12",
        "Scenario Matrix",
        [
            "支持场景创建、编辑、删除。",
            "支持将某一场景选定为 Official Scenario。",
            "New Scenario 确认后进入场景测算页。",
        ],
        images=[
            ("image20.png", "图 3-17 新建 Scenario 确认（示意）"),
            ("image21.png", "图 3-18 场景测算页总览（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-13",
        "场景测算页 — Scenario Info 与 Associated Data",
        [
            "顶部 Scenario Info：展示 Toolkit / Exercise / Scenario 基本信息及预测模拟输入参数。",
            "中部 Associated Data：展示场景引用的系统关联数据，按选项卡组织。",
        ],
    )

    add_req(
        doc,
        "REQ-SU-14",
        "Associated Data — Team Setup",
        [
            "展示当前场景引用的团队数据统计值。",
            "Edit 打开模态窗配置团队参数。",
        ],
        images=[
            ("image22.png", "图 3-19 Team Setup 摘要（示意）"),
            ("image23.png", "图 3-20 Team Setup 编辑（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-15",
        "Associated Data — TMS Median Source",
        [
            "提供两种 Median 来源：System-calculated median（默认）与 Manual median input。",
            "System-calculated：基于系统 TMS 明细计算 Cycle Time / Median，展示统计结果与 Control Chart；Edit 可过滤、查看、删除明细。",
            "Manual median input：不使用系统 TMS 明细；须填写人工 Median、覆写理由，并支持上传 Support Files。",
            "只读/审批视图中，Manual 场景不以可编辑控件呈现，而以文本表格展示已确认信息。",
        ],
        images=[
            ("image24.png", "图 3-21 System-calculated median（示意）"),
            ("image25.png", "图 3-22 TMS 明细编辑（示意）"),
            ("image26.png", "图 3-23 Manual median input（示意）"),
            ("image27.png", "图 3-24 Support Files 上传（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-16",
        "Associated Data — Production Support / Calendar / Volume",
        [
            "Production Support：展示统计；Edit 可增删 Support 数据。",
            "Calendar：只读摘要展示 Country Baseline 与 Holiday days 合计；Edit 打开完整节假日配置（增删）。",
            "Volume Input：展示 Volume Summary；Edit 支持月/日/时段明细的增删与导入（不强制展示 Volume Validation 独立面板）。",
        ],
        images=[
            ("image28.png", "图 3-25 Production Support 摘要（示意）"),
            ("image29.png", "图 3-26 Production Support 编辑（示意）"),
            ("image30.png", "图 3-27 Calendar 摘要（示意）"),
            ("image31.png", "图 3-28 Calendar 编辑（示意）"),
            ("image32.png", "图 3-29 Volume Summary（示意）"),
            ("image33.png", "图 3-30 Volume 明细编辑（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-17",
        "Forecast & Simulation",
        [
            "依据场景输入参数、关联数据与模拟参数生成预测与模拟结果，并以列表与图表展示。",
            "Sizing Simulation：输入 Right Sizing HC 后 Run Simulation，展示结果。",
            "在满足 Slot 模拟条件且已完成 Sizing 模拟后，激活 Slot Simulation；维护班次后 Run Simulation 并展示结果。",
            "Save Scenario 保存并返回练习设置页；可多场景测算与比较。",
            "Save Official Scenario：选择场景后确认保存为官方场景。",
        ],
        images=[
            ("image34.png", "图 3-31 Sizing Simulation 输入（示意）"),
            ("image35.png", "图 3-32 Sizing 结果（示意）"),
            ("image36.png", "图 3-33 Slot Simulation 输入（示意）"),
            ("image37.png", "图 3-34 Slot 结果（示意）"),
            ("image38.png", "图 3-35 Scenario 比较（示意）"),
            ("image39.png", "图 3-36 Save Official Scenario（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-18",
        "Submit For Validation",
        [
            "提交前打开提交准备模态框，包含：流程流转信息、Pre-submit Validation 结果、Submission Remarks。",
            "Pre-submit Validation 至少覆盖：TMS coverage、Daily vs Monthly、Per-slot 等检查项及严重级别。",
            "存在 Severe 未通过项时，必须填写 Remarks 后方可 Confirm 提交。",
            "提交成功后进入 Submitted Exercise Details。",
        ],
        images=[("image40.png", "图 3-37 Submit For Validation（示意）")],
    )

    add_req(
        doc,
        "REQ-SU-19",
        "Submitted Exercise Details",
        [
            "Submitted Exercise 选项卡：展示 Official Scenario Package、Shared KPI Line Allocation、Associated Data 及 Forecast & Simulation 结果。",
            "支持 View Exercise Snapshot 查看测算快照。",
            "Approval 选项卡：展示 Approval Step、Approval List。",
        ],
        images=[
            ("image41.png", "图 3-38 Submitted Exercise Details — Submitted Exercise 选项卡（示意）"),
            ("image42.png", "图 3-39 Submitted Exercise Details — Approval 选项卡（示意）"),
            ("image43.png", "图 3-40 Submitted Exercise Details — Exercise Snapshot（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-SU-20",
        "审批中 / 归档列表",
        [
            "Supervisor 可查询、查看审批中的练习。",
            "Supervisor 可查询、查看已归档的练习。",
        ],
        images=[
            ("image44.png", "图 3-41 Under Review（示意）"),
            ("image45.png", "图 3-42 Archived（示意）"),
        ],
    )

    # ========== 4. Approver ==========
    add_heading_cn(doc, "4. Approver 工作流需求", 1)

    add_para(
        doc,
        "说明：Approver Workspace 侧栏包含 Approval Queue、RST Repository、Support Repository、Validation Workflow。Manager / Center Delivery Head / Local Transformation Head 共用同一工作台，队列按审批步骤与管辖范围过滤。",
        size=10,
        color=RGBColor(89, 89, 89),
    )

    add_req(
        doc,
        "REQ-AP-01",
        "审批队列",
        [
            "审批人可查询待审批任务（Awaiting Me / Overdue / Due Within 2 Days / High-risk 等汇总）。",
            "外侧过滤：Exercise Code、Toolkit；More Filters 内支持 Submitted Date From–To。",
            "通过 Review 进入提交包审阅。",
        ],
        images=[("ap-queue.png", "图 4-1 Approval Queue（示意）")],
    )

    add_req(
        doc,
        "REQ-AP-02",
        "Submission Review",
        [
            "Submitted Exercise 选项卡：只读审阅 Official Scenario Package、Shared KPI Line Allocation、Associated Data 明细、Forecast & Simulation 输入与结果。",
            "Approval 选项卡：展示 Approval Step、Approval List；填写 Decision / Comment；支持 Approve / Return To Supervisor。",
            "支持 View Exercise Snapshot 与 Download Summary（PDF）。",
            "审批链：Supervisor 提交 → Manager → Center Delivery Head → Local Transformation Head → 系统通知。",
        ],
        images=[
            ("ap-review.png", "图 4-2 Submitted Exercise 审阅（示意）"),
            ("ap-decision.png", "图 4-3 Approval 决策（示意）"),
            ("ap-snapshot.png", "图 4-4 Exercise Snapshot（示意）"),
        ],
    )

    add_req(
        doc,
        "REQ-AP-03",
        "RST Repository（Approver）",
        [
            "Approver 可查看管辖范围内已提交 / 校验相关 RST 记录。",
            "外侧过滤：GBS / Domain / PL 等；More Filters 支持 Submitted Date From–To。",
            "支持导出。",
        ],
        images=[("ap-repository.png", "图 4-5 Approver — RST Repository（示意）")],
    )

    add_req(
        doc,
        "REQ-AP-04",
        "Support Repository（Approver）",
        [
            "Approver 可查看 Production Support Repository。",
            "外侧过滤：GBS Center / Standard Category / Toolkit；More Filters 支持 Submitted Date From–To。",
            "展示 Support FTE 汇总指标；不强制展示 Category Mix / Tool support 独立信号卡片。",
            "支持导出。",
        ],
        images=[("ap-supportrepo.png", "图 4-6 Approver — Support Repository（示意）")],
    )

    add_req(
        doc,
        "REQ-AP-05",
        "Validation Workflow（Approver）",
        [
            "展示审批链路卡点与 aging，支撑 Delivery / Transformation 跟进。",
            "外侧过滤：Exercise No、GBS、Domain、PL3、Toolkit、Aging（max days）；More Filters 支持 Submitted Date From–To。",
            "列表字段含 Exercise No、当前步骤、当前 Owner、Aging、Capacity Creation 等。",
        ],
        images=[("ap-validation.png", "图 4-7 Approver — Validation Workflow（示意）")],
    )

    # ========== 5. HO ==========
    add_heading_cn(doc, "5. HO Governance 工作流需求", 1)

    add_para(
        doc,
        "说明：HO Governance 侧栏为 Global Dashboard、RST Repository、Support Repository、Benchmarking 四类页面（不含 Validation Workflow，该能力归 Approver）。Dashboard 宏观指标依赖 Applicable PL3 母集与 Validated 事件日；若本期尚未落地母集，可采用演示数据，但字段口径须与 Repository 一致。",
        size=10,
        color=RGBColor(89, 89, 89),
    )

    add_req(
        doc,
        "REQ-HO-01",
        "Global Dashboard",
        [
            "展示 RST completion、Never done、Stuck in validation、Capacity Creation YTD、YTD % vs Actual Delivery HC 等指标。",
            "按 GBS Center 展示完成与老化图表及明细表。",
            "支持按 GBS 下钻 Domain 完成率 / 老化对比。",
            "不强制展示独立 Validation Bottlenecks 面板（卡点明细见 Approver Validation Workflow）。",
        ],
        images=[("ho-dashboard.png", "图 5-1 Global Dashboard（示意）")],
    )

    add_req(
        doc,
        "REQ-HO-02",
        "RST Repository",
        [
            "外侧过滤：Exercise No、Carrier、GBS、Domain、PL 等；More Filters 支持 Submitted Date From–To（不再以独立 Period 主筛选项为必需要求）。",
            "表格字段至少包括：Exercise No、Carrier、GBS Site/Country、Domain、PL1–PL3、Toolkit、Shared KPI Line、Delivery HC、Right Sizing HC、Production Support、Capacity Creation 及百分比、Volume Increase % YoY。",
            "支持导出。",
        ],
        images=[("ho-repository.png", "图 5-2 RST Repository（示意）")],
    )

    add_req(
        doc,
        "REQ-HO-03",
        "Production Support Repository",
        [
            "外侧过滤：GBS Center / Standard Category / Toolkit；More Filters 支持 Submitted Date From–To。",
            "汇总 Support FTE 等核心指标；不强制展示 Category Mix Signal / Tool support / Raw rows 独立卡片。",
            "支持导出与分页。",
        ],
        images=[("ho-supportrepo.png", "图 5-3 Support Repository（示意）")],
    )

    add_req(
        doc,
        "REQ-HO-04",
        "Benchmarking",
        [
            "提供同一 PL3 下跨组织 / 跨 Toolkit 的对标分析视图。",
            "外侧过滤：GBS / Domain / PL1–PL3；More Filters 支持 Submitted Date From–To。",
            "不强制展示独立 Outlier Signals 面板。",
        ],
        images=[("ho-benchmark.png", "图 5-4 Benchmarking（示意）")],
    )

    # ========== 6. 业务规则 ==========
    add_heading_cn(doc, "6. 关键业务规则（确认项）", 1)

    add_table(
        doc,
        ["编号", "规则描述", "确认结果"],
        [
            ["BR-01", "Capacity Creation = Delivery HC − Right Sizing HC − Production Support。", "□ 同意  □ 调整"],
            ["BR-02", "官方场景（Official Scenario）未选定前，不得提交 Validation。", "□ 同意  □ 调整"],
            ["BR-03", "Submit 时若存在 Severe 校验失败，必须填写 Remarks。", "□ 同意  □ 调整"],
            ["BR-04", "TMS Median 支持 System-calculated 与 Manual；Manual 须填写理由与支持文件。", "□ 同意  □ 调整"],
            ["BR-05", "删除 Exercise 不级联删除 Toolkit / Team / Calendar / Volume / Support 等模块主数据。", "□ 同意  □ 调整"],
            ["BR-06", "审批链为 Manager → Center Delivery Head → Local Transformation Head。", "□ 同意  □ 调整"],
            ["BR-07", "Reporting Period 按 Submitted / Validated 事件日统计；Coverage Period 按 Volume/Forecast 区间统计，二者不可混用。", "□ 同意  □ 调整"],
            ["BR-08", "Agent 仅可操作本人 Session；Supervisor 可管理团队 Embedded TMS。", "□ 同意  □ 调整"],
        ],
        col_widths=[2, 10.5, 3.5],
    )

    # ========== 7. 验收要点 ==========
    add_heading_cn(doc, "7. 验收要点（摘要）", 1)
    add_numbered(doc, "Agent 可完成 Session 开始/暂停/恢复/结束，并在列表中查询删除。")
    add_numbered(doc, "Supervisor 可完成 Toolkit 配置 → 主数据维护 → Exercise/Scenario 测算 → Official Scenario → Submit。")
    add_numbered(doc, "提交包可完整展示 Package、KPI Allocation、Associated Data、Simulation 结果与审批轨迹。")
    add_numbered(doc, "Approver 可按步骤审阅并决策，可查看 Snapshot / Summary，并可打开 RST Repository、Support Repository、Validation Workflow。")
    add_numbered(doc, "HO 可打开 Dashboard / Repository / Support / Benchmark 四类治理页面（不含 Validation Workflow）。")

    # ========== 8. 待确认开放项 ==========
    add_heading_cn(doc, "8. 待确认 / 开放项", 1)
    add_table(
        doc,
        ["编号", "开放项", "建议处理", "确认结果"],
        [
            ["OP-01", "Applicable PL3 母集来源（支撑 Never done / Completion %）", "明确主数据责任方与更新频率", "□ 已确认  □ 本期不做"],
            ["OP-02", "Actual Delivery HC 权威来源（Timesheet / Shared KPI）", "明确对账规则与字段映射", "□ 已确认  □ 本期不做"],
            ["OP-03", "Validated Date 落库与 Dashboard YTD/aging 口径", "与 Reporting Period 规则一并确认", "□ 已确认  □ 本期不做"],
            ["OP-04", "Volume Increase % YoY 计算窗口与基期", "产品给出公式后纳入 Repository", "□ 已确认  □ 本期不做"],
            ["OP-05", "Download Summary PDF 模板字段清单", "业务提供必填字段", "□ 已确认  □ 本期不做"],
        ],
        col_widths=[1.8, 5.5, 4.2, 3],
    )

    # ========== 9. 签批 ==========
    add_heading_cn(doc, "9. 确认与签批", 1)
    add_para(
        doc,
        "本人/本部门已审阅本需求确认书所列功能范围、业务规则与开放项，确认可作为后续设计开发与验收基线（含已勾选调整项的书面修订）。",
        size=10.5,
        space_after=14,
    )

    add_table(
        doc,
        ["角色", "姓名", "部门", "签字", "日期"],
        [
            ["业务负责人", "", "", "", ""],
            ["产品经理", "", "", "", ""],
            ["研发负责人", "", "", "", ""],
            ["测试 / 验收负责人", "", "", "", ""],
            ["HO Governance 代表", "", "", "", ""],
        ],
        col_widths=[3.2, 2.5, 3, 3, 2.5],
    )

    add_para(doc, "修订记录", size=12, bold=True, space_before=16, space_after=6)
    add_table(
        doc,
        ["版本", "日期", "作者", "修订说明"],
        [
            ["V1.0", "2026-07-27", "", "基于 Web Design 原型说明整理为首版需求确认书。"],
            ["V1.1", "2026-07-31", "", "按最新 Prototype 更新：Approver 增加 Repository/Support/Validation Workflow；HO 移除 Validation Workflow 与 Bottlenecks；仓储过滤改为 More Filters + Submitted Date；全面替换最新截图。"],
        ],
        col_widths=[2, 3, 3, 7.5],
    )

    # Footer note
    add_para(
        doc,
        "— 文档结束 —",
        size=10,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=24,
        color=RGBColor(128, 128, 128),
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(OUT))
    print(f"Saved: {OUT}")
    print(f"Size: {OUT.stat().st_size / 1024 / 1024:.2f} MB")


if __name__ == "__main__":
    build()
